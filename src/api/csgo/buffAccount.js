import request from '@/utils/request'

// 查询BUFF账号列表
export function listBuffAccount(query) {
  return request({
    url: '/csgo/buffAccount/list',
    method: 'get',
    params: query
  })
}

// 新增BUFF账号
export function addBuffAccount(data) {
  return request({
    url: '/csgo/buffAccount',
    method: 'post',
    data: data
  })
}

// 通过 session 解析账号信息
export function resolveBuffAccountProfile(data) {
  return request({
    url: '/csgo/buffAccount/resolveProfile',
    method: 'post',
    data: data
  })
}

// 启动二维码登录
export function startBuffQrLogin(data) {
  return request({
    url: '/csgo/buffAccount/qr/start',
    method: 'post',
    data: data
  })
}

// 轮询二维码登录状态
export function pollBuffQrLogin(data) {
  return request({
    url: '/csgo/buffAccount/qr/poll',
    method: 'post',
    data: data
  })
}

// 删除BUFF账号
export function delBuffAccount(accountId) {
  return request({
    url: '/csgo/buffAccount/' + accountId,
    method: 'delete'
  })
}

// 刷新BUFF账号
export function refreshBuffAccount(accountId) {
  return request({
    url: '/csgo/buffAccount/refresh/' + accountId,
    method: 'post'
  })
}

// 查询绑定Steam
export function listBuffAccountSteam(accountId) {
  return request({
    url: '/csgo/buffAccount/steam/' + accountId,
    method: 'get'
  })
}

// 设置代理
export function bindBuffAccountProxy(data) {
  return request({
    url: '/csgo/buffAccount/bindProxy',
    method: 'put',
    data: data
  })
}

// 切换用途（下单/扫货）
export function updateBuffAccountUsage(accountId, data) {
  return request({
    url: '/csgo/buffAccount/usage/' + accountId,
    method: 'put',
    data: data
  })
}

// 扫货账号：可导入的下单账号列表
export function listOrderBuffAccountOptions() {
  return request({
    url: '/csgo/buffAccount/import/order/options',
    method: 'get'
  })
}

// 扫货账号：从下单账号导入
export function importBuffAccountFromOrder(sourceAccountId) {
  return request({
    url: '/csgo/buffAccount/import/order/' + sourceAccountId,
    method: 'post'
  })
}
