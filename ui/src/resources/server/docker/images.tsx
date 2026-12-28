import { ReactNode } from "react";
import { useServerDockerSearch } from ".";
import { useDockerSelectionState, useRead } from "@/lib/hooks";
import { dockerSelectKey } from "@/lib/docker-selection";
import { filterBySplit } from "mogh_ui";
import { fmtBytes } from "@/lib/disk";
import { Section } from "mogh_ui";
import { Badge, Group } from "@mantine/core";
import { DataTable, SortableHeader } from "mogh_ui";
import DeleteSelected from "@/components/docker/delete-selected";
import DockerResourceLink from "@/components/docker/link";
import { SearchInput } from "mogh_ui";

export default function ServerImages({
  id,
  titleOther,
}: {
  id: string;
  titleOther: ReactNode;
}) {
  const [search, setSearch] = useServerDockerSearch();
  const images =
    useRead("ListImages", { server: id }, { refetchInterval: 10_000 }).data ??
    [];

  const filtered = filterBySplit(images, search, (image) => image.name);
  // The rows shown only (lib/docker-selection.ts), without containers.
  const unused = filtered.filter(({ in_use }) => !in_use);
  const selectionState = useDockerSelectionState(
    "Image",
    unused.map((image) => dockerSelectKey(id, image.id)),
  );
  const [selection, setSelection] = selectionState;

  return (
    <Section titleOther={titleOther}>
      <Group>
        <DeleteSelected
          kind="Image"
          selected={unused
            .filter((image) => selection[dockerSelectKey(id, image.id)])
            .map(({ id: image, name }) => ({
              server_id: id,
              id: image,
              name,
            }))}
          onStarted={() => setSelection({})}
        />
        <SearchInput value={search} onSearch={setSearch} />
      </Group>

      <DataTable
        mih="60vh"
        tableKey="server-images"
        data={filtered}
        selectOptions={{
          selectKey: (image) => dockerSelectKey(id, image.id),
          state: selectionState,
          canSelectRow: (row) => !row.original.in_use,
        }}
        columns={[
          {
            accessorKey: "name",
            header: ({ column }) => (
              <SortableHeader column={column} title="Name" />
            ),
            cell: ({ row }) => (
              <DockerResourceLink
                type="Image"
                serverId={id}
                name={row.original.name}
                id={row.original.id}
                extra={
                  !row.original.in_use && <Badge color="red">No containers</Badge>
                }
              />
            ),
          },
          {
            accessorKey: "id",
            header: ({ column }) => (
              <SortableHeader column={column} title="ID" />
            ),
          },
          {
            accessorKey: "size",
            header: ({ column }) => (
              <SortableHeader column={column} title="Size" />
            ),
            cell: ({ row }) =>
              row.original.size ? fmtBytes(row.original.size) : "Unknown",
          },
        ]}
      />
    </Section>
  );
}
