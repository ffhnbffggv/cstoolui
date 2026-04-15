import request from '@/utils/request'

// Sniper select - list
export function listSniperSelect(query) {
  return request({
    url: '/csgo/sniper/select/list',
    method: 'get',
    params: query
  })
}

// Sniper select - add by goods link
export function addSniperSelect(data) {
  return request({
    url: '/csgo/sniper/select/add',
    method: 'post',
    data: data
  })
}

// Sniper select - refresh one
export function refreshSniperSelect(selectId) {
  return request({
    url: '/csgo/sniper/select/refresh/' + selectId,
    method: 'post'
  })
}

// Sniper select - partial status
export function statusSniperSelect(selectIds) {
  return request({
    url: '/csgo/sniper/select/status',
    method: 'get',
    params: { selectIds: Array.isArray(selectIds) ? selectIds.join(',') : selectIds }
  })
}

// Sniper select - sync account options
export function listSniperSyncAccounts() {
  return request({
    url: '/csgo/sniper/select/syncAccounts',
    method: 'get'
  })
}

// Sniper select - sync favorites
export function syncSniperFavorites(data) {
  return request({
    url: '/csgo/sniper/select/syncFavorites',
    method: 'post',
    data: data
  })
}

// Sniper select - remove
export function removeSniperSelect(selectId) {
  return request({
    url: '/csgo/sniper/select/' + selectId,
    method: 'delete'
  })
}

// Sniper select - runtime log
export function getSniperSelectLog(query) {
  return request({
    url: '/csgo/sniper/select/log',
    method: 'get',
    params: query
  })
}
