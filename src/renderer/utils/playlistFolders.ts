export const FOLDER_PREFIX = 'folder:'
export const FOLDER_SEP = ' / '

export const isFolderId = (id?: string | null): boolean => Boolean(id?.startsWith(FOLDER_PREFIX))

export const getFolderName = (id: string): string => id.slice(FOLDER_PREFIX.length)

export const makeFolderId = (folder: string): string => `${FOLDER_PREFIX}${folder}`

export const parsePlaylistName = (name: string): { folder: string | null, label: string } => {
  const idx = name.indexOf(FOLDER_SEP)
  if (idx > 0) {
    const folder = name.slice(0, idx).trim()
    const label = name.slice(idx + FOLDER_SEP.length).trim()
    if (folder && label) return { folder, label }
  }
  return { folder: null, label: name }
}

export const getFolderChildLists = (folderName: string, lists: LX.List.UserListInfo[]): LX.List.UserListInfo[] => {
  return lists.filter(item => parsePlaylistName(item.name).folder === folderName)
}

export type PlaylistTreeNode =
  | {
    type: 'folder'
    id: string
    name: string
    children: Array<{ list: LX.List.UserListInfo, label: string }>
  }
  | {
    type: 'item'
    list: LX.List.UserListInfo
  }

export const buildPlaylistTree = (lists: LX.List.UserListInfo[]): PlaylistTreeNode[] => {
  const nodes: PlaylistTreeNode[] = []
  const folders = new Map<string, Extract<PlaylistTreeNode, { type: 'folder' }>>()
  for (const list of lists) {
    const { folder, label } = parsePlaylistName(list.name)
    if (folder) {
      let node = folders.get(folder)
      if (!node) {
        node = {
          type: 'folder',
          id: makeFolderId(folder),
          name: folder,
          children: [],
        }
        folders.set(folder, node)
        nodes.push(node)
      }
      node.children.push({ list, label })
    } else {
      nodes.push({ type: 'item', list })
    }
  }
  return nodes
}
