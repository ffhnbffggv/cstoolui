import request from '@/utils/request'

export function listPurchaseRecord(query) {
  return request({
    url: '/csgo/tradeRecord/purchase/list',
    method: 'get',
    params: query
  })
}

export function listSaleRecord(query) {
  return request({
    url: '/csgo/tradeRecord/sale/list',
    method: 'get',
    params: query
  })
}

export function syncPurchaseRecord(accountId) {
  return request({
    url: '/csgo/tradeRecord/purchase/sync/' + accountId,
    method: 'post',
    timeout: 0
  })
}

export function syncSaleRecord(accountId) {
  return request({
    url: '/csgo/tradeRecord/sale/sync/' + accountId,
    method: 'post',
    timeout: 0
  })
}

export function listTradeAccountOptions() {
  return request({
    url: '/csgo/tradeRecord/account/options',
    method: 'get'
  })
}

export function getTradeDashboardSummary() {
  return request({
    url: '/csgo/tradeRecord/dashboard/summary',
    method: 'get'
  })
}
