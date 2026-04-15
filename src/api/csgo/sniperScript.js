import request from '@/utils/request'

export function listSniperScript(query) {
  return request({
    url: '/csgo/sniper/script/list',
    method: 'get',
    params: query
  })
}

export function getSniperScript(scriptId) {
  return request({
    url: '/csgo/sniper/script/' + scriptId,
    method: 'get'
  })
}

export function addSniperScript(data) {
  return request({
    url: '/csgo/sniper/script',
    method: 'post',
    data
  })
}

export function updateSniperScript(data) {
  return request({
    url: '/csgo/sniper/script',
    method: 'put',
    data
  })
}

export function removeSniperScript(scriptIds) {
  return request({
    url: '/csgo/sniper/script/' + scriptIds,
    method: 'delete'
  })
}

export function toggleSniperScript(scriptId, startupEnabled) {
  return request({
    url: '/csgo/sniper/script/toggle/' + scriptId,
    method: 'post',
    data: { startupEnabled }
  })
}

export function listSniperScriptTaskOptions() {
  return request({
    url: '/csgo/sniper/script/options/tasks',
    method: 'get'
  })
}

export function listSniperScriptAccountOptions() {
  return request({
    url: '/csgo/sniper/script/options/accounts',
    method: 'get'
  })
}

export function getSniperScriptLog(scriptId, limit) {
  return request({
    url: '/csgo/sniper/script/log/' + scriptId,
    method: 'get',
    params: { limit }
  })
}

export function clearSniperScriptLog(scriptId) {
  return request({
    url: '/csgo/sniper/script/log/' + scriptId,
    method: 'delete'
  })
}
