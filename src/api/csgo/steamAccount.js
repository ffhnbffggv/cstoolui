import request from '@/utils/request'

// 查询Steam账号列表
export function listSteamAccount(query) {
  return request({
    url: '/csgo/steamAccount/list',
    method: 'get',
    params: query
  })
}

// 解析MAFile
export function parseSteamMafile(data) {
  return request({
    url: '/csgo/steamAccount/parseMafile',
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    data: data
  })
}

// 新增Steam账号
export function addSteamAccount(data) {
  return request({
    url: '/csgo/steamAccount',
    method: 'post',
    timeout: 300000,
    headers: { 'Content-Type': 'multipart/form-data' },
    data: data
  })
}

// 删除Steam账号
export function delSteamAccount(accountId) {
  return request({
    url: '/csgo/steamAccount/' + accountId,
    method: 'delete'
  })
}

// 测试Steam账号
export function testSteamAccount(accountId) {
  return request({
    url: '/csgo/steamAccount/test/' + accountId,
    method: 'post',
    timeout: 300000
  })
}

// 更新Steam账号 session cookies
export function refreshSteamAccount(accountId) {
  return request({
    url: '/csgo/steamAccount/refresh/' + accountId,
    method: 'post',
    timeout: 300000
  })
}
