import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable
} from '@tanstack/react-table';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import * as ContextMenu from '@radix-ui/react-context-menu';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import {
  Folder,
  HardDrive,
  Search,
  Upload,
  Users,
  Clock,
  Lock,
  Plus,
  LogIn,
  Minus
} from 'lucide-react';
import { StorageFilled, FolderOpenFilled, PersonCircle24Regular } from '@fluentui/react-icons';
import { open } from '@tauri-apps/plugin-dialog';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

type FileEntry = {
  id: string;
  name: string;
  type: 'folder' | 'file';
  owner: string;
  size: string;
  modified: string;
  secure: boolean;
};

const seedFiles: FileEntry[] = [
  { id: '1', name: 'Photos', type: 'folder', owner: 'Markus', size: '—', modified: '12.08.2008', secure: true },
  { id: '2', name: 'Work Docs', type: 'folder', owner: 'Team Helix', size: '—', modified: '03.07.2008', secure: true },
  { id: '3', name: 'Roadmap Q4.pdf', type: 'file', owner: 'Andrea', size: '1.2 MB', modified: '14.09.2008', secure: true },
  { id: '4', name: 'wuala_backups.zip', type: 'file', owner: 'System', size: '45.9 MB', modified: '26.10.2008', secure: true },
  { id: '5', name: 'Shared Music', type: 'folder', owner: 'Friends', size: '—', modified: '22.11.2008', secure: false }
];

const quickSpaces = [
  { id: 'my', label: 'Meine Dateien', icon: StorageFilled },
  { id: 'shared', label: 'Geteilt mit mir', icon: Users },
  { id: 'network', label: 'Wuala Netzwerk', icon: FolderOpenFilled },
  { id: 'activity', label: 'Aktivität', icon: Clock }
];

const columnHelper = createColumnHelper<FileEntry>();

function className(...parts: Array<string | false | null | undefined>) {
  return twMerge(clsx(parts));
}

function SidebarItem({ id, label, active, onClick }: { id: string; label: string; active: boolean; onClick: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id });

  return (
    <button
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={className(
        'w-full text-left px-2 py-1.5 rounded-sm text-sm',
        active ? 'bg-blue-200 border border-blue-400' : 'hover:bg-slate-100'
      )}
      onClick={() => onClick(id)}
      {...listeners}
      {...attributes}
      type="button"
    >
      {label}
    </button>
  );
}

function App() {
  const [activeSpace, setActiveSpace] = useState('my');
  const [search, setSearch] = useState('');
  const [storageGb, setStorageGb] = useState(43);
  const [openNewFolder, setOpenNewFolder] = useState(false);

  const fileQuery = useQuery({
    queryKey: ['files', activeSpace],
    queryFn: async () => seedFiles,
    initialData: seedFiles
  });

  const filtered = useMemo(
    () => fileQuery.data.filter((f) => f.name.toLowerCase().includes(search.toLowerCase())),
    [fileQuery.data, search]
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: 'Name',
        cell: (ctx) => (
          <span className="inline-flex items-center gap-2">
            {ctx.row.original.type === 'folder' ? <Folder size={16} /> : <HardDrive size={16} />} {ctx.getValue()}
          </span>
        )
      }),
      columnHelper.accessor('owner', { header: 'Besitzer' }),
      columnHelper.accessor('size', { header: 'Größe' }),
      columnHelper.accessor('modified', { header: 'Geändert' }),
      columnHelper.accessor('secure', {
        header: 'Sicherheit',
        cell: (ctx) => (ctx.getValue() ? <Lock size={14} aria-label="Verschlüsselt" /> : 'Öffentlich')
      })
    ],
    []
  );

  const table = useReactTable({
    data: filtered,
    columns,
    getCoreRowModel: getCoreRowModel()
  });

  const dropZone = useDroppable({ id: 'drop-zone' });

  return (
    <div className="min-h-screen p-4">
      <div className="wuala-window mx-auto max-w-6xl rounded-md overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-400 bg-gradient-to-b from-slate-200 to-slate-300 px-3 py-2">
          <h1 className="font-semibold text-sm tracking-wide">Wuala 2008 – Personal Cloud</h1>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="toolbar-button text-xs" aria-label="Profil">
              <PersonCircle24Regular /> Konto
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="glass-panel p-2 text-sm rounded shadow">
                <DropdownMenu.Item className="px-2 py-1">Einstellungen</DropdownMenu.Item>
                <DropdownMenu.Item className="px-2 py-1">Synchronisation</DropdownMenu.Item>
                <DropdownMenu.Item className="px-2 py-1 text-red-700 inline-flex gap-2 items-center">
                  <LogIn size={14} /> Abmelden
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </header>

        <div className="border-b border-slate-300 bg-slate-100 px-3 py-2 flex items-center gap-2 text-xs">
          <button className="toolbar-button"><Upload size={13} /> Upload</button>
          <button className="toolbar-button" onClick={() => setOpenNewFolder(true)}><Plus size={13} /> Neuer Ordner</button>
          <button className="toolbar-button" onClick={() => setStorageGb((n) => Math.max(1, n - 1))}><Minus size={13} /> Freigeben</button>
          <button className="toolbar-button" onClick={() => setStorageGb((n) => n + 1)}><Plus size={13} /> Speicher handeln</button>
          <button
            className="toolbar-button"
            onClick={async () => {
              try {
                await open({ multiple: true, title: 'Dateien auswählen' });
              } catch {
                // Browser fallback: unavailable outside Tauri runtime.
              }
            }}
          >
            Dateien wählen
          </button>
          <div className="ml-auto text-slate-700">Speicher: {storageGb} GB / 100 GB</div>
        </div>

        <DndContext>
          <PanelGroup direction="horizontal" className="h-[640px]">
            <Panel defaultSize={23} minSize={15} className="bg-slate-50 p-2 border-r border-slate-300">
              <h2 className="text-xs uppercase text-slate-500 mb-2">Bereiche</h2>
              <div className="space-y-1">
                {quickSpaces.map((space) => {
                  const Icon = space.icon;
                  return (
                    <div key={space.id} className="flex items-center gap-1">
                      <Icon />
                      <SidebarItem id={space.id} label={space.label} active={activeSpace === space.id} onClick={setActiveSpace} />
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 rounded border border-slate-300 p-2 text-xs">
                <p className="font-semibold mb-1">Wuala DNA</p>
                <p>3 Freunde online · 2 neue Shares</p>
              </div>
            </Panel>
            <PanelResizeHandle className="w-1 bg-slate-200 hover:bg-blue-300" />
            <Panel minSize={50}>
              <main className="p-3 space-y-3">
                <div className="glass-panel rounded px-3 py-2 flex items-center gap-2">
                  <Search size={14} />
                  <input
                    aria-label="Suche"
                    className="w-full bg-transparent border-none outline-none"
                    placeholder="Dateien durchsuchen..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div
                  ref={dropZone.setNodeRef}
                  className={className(
                    'border rounded p-2 text-xs',
                    dropZone.isOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50'
                  )}
                >
                  Ziehe Dateien hierher für Upload / Synchronisation
                </div>

                <ContextMenu.Root>
                  <ContextMenu.Trigger>
                    <table className="w-full border border-slate-300 text-sm bg-white">
                      <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                        {table.getHeaderGroups().map((headerGroup) => (
                          <tr key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                              <th key={header.id} className="px-2 py-2 text-left">
                                {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                              </th>
                            ))}
                          </tr>
                        ))}
                      </thead>
                      <tbody>
                        {table.getRowModel().rows.map((row) => (
                          <tr key={row.id} className="file-row">
                            {row.getVisibleCells().map((cell) => (
                              <td key={cell.id} className="px-2 py-2">
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </ContextMenu.Trigger>
                  <ContextMenu.Portal>
                    <ContextMenu.Content className="glass-panel rounded p-1 text-sm shadow">
                      <ContextMenu.Item className="px-2 py-1">Öffnen</ContextMenu.Item>
                      <ContextMenu.Item className="px-2 py-1">Freigeben</ContextMenu.Item>
                      <ContextMenu.Item className="px-2 py-1">Versionen</ContextMenu.Item>
                    </ContextMenu.Content>
                  </ContextMenu.Portal>
                </ContextMenu.Root>
              </main>
            </Panel>
          </PanelGroup>
        </DndContext>
      </div>

      <Dialog.Root open={openNewFolder} onOpenChange={setOpenNewFolder}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 w-[350px] -translate-x-1/2 -translate-y-1/2 rounded border border-slate-400 bg-white p-4 shadow-xl">
            <Dialog.Title className="text-sm font-semibold">Neuer Wuala Ordner</Dialog.Title>
            <Dialog.Description className="text-xs mt-1 text-slate-600">
              Lege einen Ordner an und verteile Zugriffsrechte wie 2008.
            </Dialog.Description>
            <input className="mt-3 w-full border border-slate-300 rounded px-2 py-1 text-sm" defaultValue="Neue Sammlung" />
            <div className="mt-3 flex justify-end gap-2">
              <Dialog.Close className="toolbar-button">Abbrechen</Dialog.Close>
              <Dialog.Close className="toolbar-button">Speichern</Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

export default App;
