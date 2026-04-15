import request from '@/utils/request'

// Manual listing - list
export function listManualListing(query) {
  return request({
    url: '/csgo/listing/manual/list',
    method: 'get',
    params: query
  })
}

// Manual listing - item options
export function getManualItemOptions(query) {
  return request({
    url: '/csgo/listing/manual/itemOptions',
    method: 'get',
    params: query
  })
}

// Manual listing - sync inventory
export function syncManualInventory(data) {
  return request({
    url: '/csgo/listing/manual/syncInventory',
    method: 'post',
    data: data,
    timeout: 120000
  })
}

// Manual listing - read BUFF listing
export function readBuffManualListing(data) {
  return request({
    url: '/csgo/listing/manual/readBuffListing',
    method: 'post',
    data: data
  })
}

// Manual listing - read UU listing
export function readUuManualListing(data) {
  return request({
    url: '/csgo/listing/manual/readUuListing',
    method: 'post',
    data: data
  })
}

// Manual listing - quick price (legacy)
export function quickPriceManual(data) {
  return request({
    url: '/csgo/listing/manual/quickPrice',
    method: 'post',
    data: data
  })
}

// Manual listing - price by wear ranges
export function priceByWearManual(data) {
  return request({
    url: '/csgo/listing/manual/priceByWear',
    method: 'post',
    data: data
  })
}

// Manual listing - quick list
export function quickListManual(data) {
  return request({
    url: '/csgo/listing/manual/quickList',
    method: 'post',
    data: data
  })
}

// Manual listing - quick unlist
export function quickUnlistManual(data) {
  return request({
    url: '/csgo/listing/manual/quickUnlist',
    method: 'post',
    data: data
  })
}

// Manual listing - runtime logs
export function getManualListingLog(query) {
  return request({
    url: '/csgo/listing/manual/log',
    method: 'get',
    params: query
  })
}

// Manual listing - quick options
export function getManualQuickOptions(query) {
  return request({
    url: '/csgo/listing/manual/quickOptions',
    method: 'get',
    params: query
  })
}

// Manual listing - wear rule read
export function getManualWearRule(query) {
  return request({
    url: '/csgo/listing/manual/wearRule',
    method: 'get',
    params: query
  })
}

// Manual listing - purchase price match
export function getManualPurchasePrice(data) {
  return request({
    url: '/csgo/listing/manual/purchasePrice',
    method: 'post',
    data: data
  })
}

// Manual listing - wear rule save
export function saveManualWearRule(data) {
  return request({
    url: '/csgo/listing/manual/wearRule/save',
    method: 'post',
    data: data
  })
}

// Auto listing - rule list
export function listAutoListingRule(query) {
  return request({
    url: '/csgo/listing/auto/rule/list',
    method: 'get',
    params: query
  })
}

// Auto listing - add rule
export function addAutoListingRule(data) {
  return request({
    url: '/csgo/listing/auto/rule',
    method: 'post',
    data: data
  })
}

// Auto listing - edit rule
export function updateAutoListingRule(data) {
  return request({
    url: '/csgo/listing/auto/rule',
    method: 'put',
    data: data
  })
}

// Auto listing - delete rule
export function delAutoListingRule(ruleId) {
  return request({
    url: '/csgo/listing/auto/rule/' + ruleId,
    method: 'delete'
  })
}

// Auto listing - start rule
export function startAutoListingRule(ruleId) {
  return request({
    url: '/csgo/listing/auto/rule/start/' + ruleId,
    method: 'post'
  })
}

// Auto listing - stop rule
export function stopAutoListingRule(ruleId) {
  return request({
    url: '/csgo/listing/auto/rule/stop/' + ruleId,
    method: 'post'
  })
}
