import request from '@/utils/request'

export function listSniperTask(query) {
  return request({
    url: '/csgo/sniper/task/list',
    method: 'get',
    params: query
  })
}

export function getSniperTask(taskId) {
  return request({
    url: '/csgo/sniper/task/' + taskId,
    method: 'get'
  })
}

export function listSniperTaskNames() {
  return request({
    url: '/csgo/sniper/task/taskNames',
    method: 'get'
  })
}

export function listSniperTaskGoodsOptions() {
  return request({
    url: '/csgo/sniper/task/goodsOptions',
    method: 'get'
  })
}

export function listSniperTaskOptions() {
  return request({
    url: '/csgo/sniper/task/taskOptions',
    method: 'get'
  })
}

export function addSniperTask(data) {
  return request({
    url: '/csgo/sniper/task',
    method: 'post',
    data
  })
}

export function updateSniperTask(data) {
  return request({
    url: '/csgo/sniper/task',
    method: 'put',
    data
  })
}

export function addSniperTaskFromSelect(data) {
  return request({
    url: '/csgo/sniper/task/addFromSelect',
    method: 'post',
    data
  })
}

export function removeSniperTask(taskIds) {
  return request({
    url: '/csgo/sniper/task/' + taskIds,
    method: 'delete'
  })
}

