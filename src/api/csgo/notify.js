import request from '@/utils/request'

// 查询通知配置列表
export function listNotify(query) {
  return request({
    url: '/csgo/notify/list',
    method: 'get',
    params: query
  })
}

// 查询通知配置详情
export function getNotify(notifyId) {
  return request({
    url: '/csgo/notify/' + notifyId,
    method: 'get'
  })
}

// 新增通知配置
export function addNotify(data) {
  return request({
    url: '/csgo/notify',
    method: 'post',
    data: data
  })
}

// 修改通知配置
export function updateNotify(data) {
  return request({
    url: '/csgo/notify',
    method: 'put',
    data: data
  })
}

// 删除通知配置
export function delNotify(notifyId) {
  return request({
    url: '/csgo/notify/' + notifyId,
    method: 'delete'
  })
}

// 测试消息推送
export function testNotify(notifyId) {
  return request({
    url: '/csgo/notify/test/' + notifyId,
    method: 'post'
  })
}
