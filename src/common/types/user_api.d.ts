declare namespace LX {
  namespace UserApi {
    type UserApiSourceInfoType = 'music'
    type UserApiSourceInfoActions = 'musicUrl' | 'lyric' | 'pic'

    interface UserApiSourceInfo {
      name: string
      type: UserApiSourceInfoType
      actions: UserApiSourceInfoActions[]
      qualitys: LX.Quality[]
    }

    type UserApiSources = Record<LX.Source, UserApiSourceInfo>


    interface SyncRequest { repo: string, strict: boolean }
    interface SyncResult {
      list: UserApiInfo[]
      synced: string[]
      updated: string
      added: number
      changed: number
      removed: number
      blocked: string[]
      failed: string[]
      excluded: string[]
    }

    interface UserApiInfoFull {
      syncRepo?: string
      syncSlug?: string
      syncStatus?: '可用' | '异常' | '未标注'
      syncedAt?: string
      scriptHash?: string
      id: string
      name: string
      description: string
      script: string
      allowShowUpdateAlert: boolean
      author?: string
      homepage?: string
      version?: string
      sources?: UserApiSources
    }

    type UserApiInfo = Omit<UserApiInfoFull, 'script'>

    interface UserApiStatus {
      status: boolean
      message?: string
      apiInfo?: UserApiInfo
    }

    interface UserApiUpdateInfo {
      name: string
      description: string
      log: string
      updateUrl?: string
    }

    interface Lane {
      key: string
      id?: string
      request?: UserApiRequestParams
    }
    type LaneResult = UserApiSources | string | null

    interface UserApiRequestParams {
      requestKey: string
      data: any
    }
    type UserApiRequestCancelParams = string
    type UserApiSetApiParams = string

    interface UserApiSetAllowUpdateAlertParams {
      id: string
      enable: boolean
    }

    interface ImportUserApi {
      apiInfo: UserApiInfo
      apiList: UserApiInfo[]
    }

  }
}
