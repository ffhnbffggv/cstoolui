import request from '@/utils/request'

// 查询自动发货任务列表
export function listAutoDelivery(query) {
  return request({
    url: '/csgo/autoDelivery/list',
    method: 'get',
    params: query
  })
}

// 查询自动发货添加选项
export function getAutoDeliveryOptions() {
  return request({
    url: '/csgo/autoDelivery/options',
    method: 'get'
  })
}

// 新增自动发货任务
export function addAutoDelivery(data) {
  return request({
    url: '/csgo/autoDelivery',
    method: 'post',
    data: data
  })
}

// 启动自动发货任务
export function startAutoDelivery(taskId) {
  return request({
    url: '/csgo/autoDelivery/start/' + taskId,
    method: 'post'
  })
}

// 停止自动发货任务
export function stopAutoDelivery(taskId) {
  return request({
    url: '/csgo/autoDelivery/stop/' + taskId,
    method: 'post'
  })
}

// 查看自动发货任务日志
export function getAutoDeliveryLog(taskId, lines) {
  return request({
    url: '/csgo/autoDelivery/log/' + taskId,
    method: 'get',
    params: { lines: lines }
  })
}

// 删除自动发货任务
export function delAutoDelivery(taskId) {
  return request({
    url: '/csgo/autoDelivery/' + taskId,
    method: 'delete'
  })
}

