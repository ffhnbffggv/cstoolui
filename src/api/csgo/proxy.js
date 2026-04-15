import request from '@/utils/request'

// 查询HTTP代理列表
export function listProxy(query) {
  return request({
    url: '/csgo/proxy/list',
    method: 'get',
    params: query
  })
}

// 查询HTTP代理详情
export function getProxy(proxyId) {
  return request({
    url: '/csgo/proxy/' + proxyId,
    method: 'get'
  })
}

// 新增HTTP代理
export function addProxy(data) {
  return request({
    url: '/csgo/proxy',
    method: 'post',
    data: data
  })
}

// 修改HTTP代理
export function updateProxy(data) {
  return request({
    url: '/csgo/proxy',
    method: 'put',
    data: data
  })
}

// 删除HTTP代理
export function delProxy(proxyId) {
  return request({
    url: '/csgo/proxy/' + proxyId,
    method: 'delete'
  })
}

// 测试HTTP代理
export function testProxy(proxyId) {
  return request({
    url: '/csgo/proxy/test/' + proxyId,
    method: 'post'
  })
}
