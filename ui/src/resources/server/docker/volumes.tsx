import { ReactNode } from "react";
import { useServerDockerSearch } from ".";
import { useDockerSelectionState, useRead } from "@/lib/hooks";
import { dockerSelectKey } from "@/lib/docker-selection";
import { filterBySplit } from "mogh_ui";
import { Section } from "mogh_ui";
import { Badge, Group } from "@mantine/core";
import { DataTable, SortableHeader } from "mogh_ui";
import DeleteSelected from "@/components/docker/delete-selected";
import DockerResourceLink from "@/components/docker/link";
import { SearchInput } from "mogh_ui";

export default function ServerVolumes({
  id,
  titleOther,
}: {
  id: string;
  titleOther: ReactNode;
}) {
  const [search, setSearch] = useServerDockerSearch();
  const volumes =
    useRead("ListVolumes", { server: id }, { refetchInterval: 10_000 }).data ??
    [];

  const filtered = filterBySplit(volumes, search, (volume) => volume.name);
  // The rows shown only (lib/docker-selection.ts), without containers.
  const unused = filtered.filter(({ in_use }) => !in_use);
  const selectionState = useDockerSelectionState(
    "Volume",
    unused.map((volume) => dockerSelectKey(id, volume.name)),
  );
  const [selection, setSelection] = selectionState;

  return (
    <Section titleOther={titleOther}>
      <Group>
        <DeleteSelected
          kind="Volume"
          selected={unused
            .filter((volume) => selection[dockerSelectKey(id, volume.name)])
            .map(({ name, created }) => ({
              server_id: id,
              name,
              created,
            }))}
          onStarted={() => setSelection({})}
        />
        <SearchInput value={search} onSearch={setSearch} />
      </Group>

      <DataTable
        mih="60vh"
        tableKey="server-volumes"
        data={filtered}
        selectOptions={{
          selectKey: (volume) => dockerSelectKey(id, volume.name),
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
                type="Volume"
                serverId={id}
                name={row.original.name}
                extra={
                  !row.original.in_use && <Badge color="red">No containers</Badge>
                }
              />
            ),
          },
          {
            accessorKey: "driver",
            header: ({ column }) => (
              <SortableHeader column={column} title="Driver" />
            ),
          },
          {
            accessorKey: "scope",
            header: ({ column }) => (
              <SortableHeader column={column} title="Scope" />
            ),
          },
        ]}
      />
    </Section>
  );
}
