<template>
  <div class="app-container">
    <el-form ref="queryForm" :model="queryParams" class="query-form" label-width="84px">
      <el-row :gutter="12">
        <el-col :span="8">
          <el-form-item label="STEAM账号" prop="steamAccountId" :label-width="'96px'">
            <el-select
              v-model="queryParams.steamAccountId"
              placeholder="请选择"
              clearable
              filterable
              style="width: 100%"
              @change="handleSteamAccountChange"
            >
              <el-option
                v-for="item in steamAccountOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="登录状态">
            <el-tag :type="currentLoginStatus.type" effect="dark" size="small">{{ currentLoginStatus.label }}</el-tag>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="物品名称" prop="goodsName">
            <el-input
              v-model="queryParams.goodsName"
              placeholder="请输入关键字"
              clearable
              @input="handleGoodsNameInput"
              @clear="handleFilterChange"
              @keyup.enter.native="handleFilterChange"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="6">
        <el-col :span="5">
          <el-form-item label="饰品" prop="goodsItemName">
            <el-select
              v-model="queryParams.goodsItemName"
              placeholder="请选择"
              clearable
              filterable
              :loading="itemOptionsLoading"
              class="compact-filter-select"
              @change="handleFilterChange"
            >
              <el-option
                v-for="item in itemOptions"
                :key="item"
                :label="item"
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="5">
          <el-form-item label="交易状态" prop="tradeStatus">
            <el-select
              v-model="queryParams.tradeStatus"
              placeholder="请选择"
              clearable
              class="compact-filter-select"
              @change="handleFilterChange"
            >
              <el-option label="可出售" value="TRADEABLE" />
              <el-option label="不可出售" value="LOCKED" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="5">
          <el-form-item label="上架状态" prop="listingStatus">
            <el-select
              v-model="queryParams.listingStatus"
              placeholder="请选择"
              clearable
              class="compact-filter-select"
              @change="handleFilterChange"
            >
              <el-option label="未上架" value="UNLISTED" />
              <el-option label="BUFF在售" value="BUFF_LISTED" />
              <el-option label="UU在售" value="UU_LISTED" />
              <el-option label="双平台在售" value="BOTH_LISTED" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="5">
          <el-form-item label="磨损" prop="wearRange">
            <el-select
              v-model="queryParams.wearRange"
              placeholder="请选择"
              clearable
              class="compact-filter-select"
              @change="handleFilterChange"
            >
              <el-option
                v-for="item in wearRangeOptions"
                :key="item"
                :label="item"
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="4">
          <el-form-item label="筛选">
            <div class="filter-actions">
              <el-button type="primary" size="mini" icon="el-icon-search" @click="handleQuery">搜索</el-button>
              <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="2">
        <el-button
          size="mini"
          plain
          icon="el-icon-refresh"
          :loading="actionLoading.sync"
          :disabled="actionLoading.sync || syncCooldownSeconds > 0"
          @click="handleSyncInventory"
        >
          {{ syncButtonText }}
        </el-button>
      </el-col>
      <el-col :span="2">
        <el-button size="mini" plain type="primary" :loading="actionLoading.buff" @click="handleReadBuff">读取BUFF上架</el-button>
      </el-col>
      <el-col :span="2">
        <el-button size="mini" plain type="warning" :loading="actionLoading.uu" @click="handleReadUu">读取UU上架</el-button>
      </el-col>
      <el-col :span="2">
        <el-button size="mini" plain type="success" @click="handleQuickList">快速上架</el-button>
      </el-col>
      <el-col :span="2">
        <el-button size="mini" plain type="danger" :loading="actionLoading.quickUnlist" @click="handleQuickUnlist">快速下架</el-button>
      </el-col>
      <el-col :span="2">
        <el-button size="mini" plain type="info" icon="el-icon-document" @click="openLogDialog">日志</el-button>
      </el-col>
    </el-row>

    <el-table
      ref="inventoryTable"
      v-loading="loading"
      :data="inventoryList"
      border
      class="manual-table"
      @selection-change="handleSelectionChange"
      @sort-change="handleSortChange"
    >
      <el-table-column type="selection" width="46" align="center" />
      <el-table-column label="物品" min-width="260" show-overflow-tooltip>
        <template slot-scope="scope">
          <div class="item-cell">
            <img v-if="scope.row.iconUrl" class="item-thumb" :src="scope.row.iconUrl" alt="" />
            <div>{{ scope.row.goodsName }}</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column
        label="磨损"
        prop="wearValueNum"
        min-width="160"
        align="center"
        sortable="custom"
        :sort-orders="['ascending', 'descending', null]"
      >
        <template slot-scope="scope">
          <span class="wear-chip">{{ scope.row.wearValue || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="印花" min-width="190" align="center">
        <template slot-scope="scope">
          <div class="attachment-list">
            <div v-for="(item, idx) in scope.row.stickerItems" :key="'s-' + idx" class="attachment-item">
              <img v-if="item.img_url" class="attachment-thumb" :src="item.img_url" alt="" />
              <div class="attachment-price">{{ formatMoney(item.sell_reference_price) }}</div>
            </div>
            <span v-if="!scope.row.stickerItems || !scope.row.stickerItems.length">-</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="挂件" min-width="190" align="center">
        <template slot-scope="scope">
          <div class="attachment-list">
            <div v-for="(item, idx) in scope.row.keychainItems" :key="'k-' + idx" class="attachment-item">
              <img v-if="item.img_url" class="attachment-thumb" :src="item.img_url" alt="" />
              <div class="attachment-price">{{ formatMoney(item.sell_reference_price) }}</div>
            </div>
            <span v-if="!scope.row.keychainItems || !scope.row.keychainItems.length">-</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="交易状态" min-width="120" align="center">
        <template slot-scope="scope">
          <span class="trade-chip" :class="tradeChipClass(scope.row)">
            {{ scope.row.tradeStatusLabel || "-" }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="BUFF价格" prop="buffSellPrice" min-width="110" align="center">
        <template slot-scope="scope">
          <span>{{ formatMoney(scope.row.buffSellPrice) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="已上架平台" min-width="120" align="center">
        <template slot-scope="scope">
          <span class="listed-chip" :class="{ listed: isBuffListed(scope.row) }">
            {{ formatListedPlatforms(scope.row.listedPlatforms) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" min-width="120" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            v-if="isBuffListed(scope.row)"
            size="mini"
            class="action-btn"
            @click="handleSingleUnlist(scope.row)"
          >
            下架
          </el-button>
          <el-button
            v-else
            size="mini"
            class="action-btn"
            @click="handleSingleList(scope.row)"
          >
            上架
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <el-dialog
      title="快速上架"
      :visible.sync="quickDialog.visible"
      width="1404px"
      append-to-body
      :close-on-click-modal="false"
    >
      <el-form inline class="quick-form">
        <el-form-item label="上架平台">
          <el-select v-model="quickDialog.platform" style="width: 120px">
            <el-option label="BUFF" value="BUFF" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择账号">
          <el-select v-model="quickDialog.platformAccountId" filterable style="width: 360px">
            <el-option
              v-for="item in quickDialog.platformAccounts"
              :key="item.accountId"
              :label="formatPlatformOption(item)"
              :value="item.accountId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="上架备注">
          <el-input
            v-model.trim="quickDialog.remark"
            style="width: 260px"
            placeholder="仅支持纯文本备注（可选）"
            maxlength="120"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <el-form inline class="quick-form">
        <el-form-item label="快速定价">
          <el-input-number
            v-model="quickDialog.quickPriceInput"
            :min="0.02"
            :step="0.01"
            :precision="2"
            size="small"
            controls-position="right"
          />
          <el-button size="small" type="primary" plain @click="applyQuickPrice">快速定价</el-button>
        </el-form-item>
        <el-form-item>
          <el-button size="small" type="warning" plain @click="wearDialog.visible = true">磨损定价</el-button>
          <el-button size="small" type="info" plain @click="removeUnpricedRows">移除未定价</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="quickDialog.rows" border size="small" max-height="520" class="quick-dialog-table">
        <el-table-column label="物品" min-width="280" show-overflow-tooltip>
          <template slot-scope="scope">
            <div class="quick-item-cell">
              <img v-if="scope.row.iconUrl" class="quick-item-thumb" :src="scope.row.iconUrl" alt="" />
              <div class="quick-item-name">{{ scope.row.goodsName }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="磨损" min-width="170" align="center">
          <template slot-scope="scope">
            <span class="no-wrap">{{ scope.row.wearValue || "-" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="购买价" width="120" align="center">
          <template slot-scope="scope">
            {{ formatMoney(scope.row.purchasePrice) }}
          </template>
        </el-table-column>
        <el-table-column label="上架价格" width="180" align="center">
          <template slot-scope="scope">
            <el-input-number
              v-model="scope.row.finalPrice"
              :min="0.02"
              :step="0.01"
              :precision="2"
              size="mini"
              controls-position="right"
              @change="onRowPriceChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="利润" min-width="180" align="center">
          <template slot-scope="scope">
            <span :class="profitClass(scope.row)">{{ formatProfit(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="在售列表(前5档)" min-width="280">
          <template slot-scope="scope">
            <div class="candidate-wrap">
              <el-button
                v-for="(candidate, idx) in normalizeCandidateList(scope.row.priceCandidates)"
                :key="scope.row.inventoryId + '-c-' + idx"
                size="mini"
                class="candidate-btn"
                @click="applyCandidatePrice(scope.row, candidate)"
              >
                {{ candidate.label }}
              </el-button>
              <span v-if="!normalizeCandidateList(scope.row.priceCandidates).length" class="no-wrap">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="center">
          <template slot-scope="scope">
            <el-button size="mini" type="danger" plain @click="removeQuickRow(scope.row)">移除</el-button>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="96" align="center">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.priceStatus === 'PRICED'" type="success" size="mini">已定价</el-tag>
            <el-tag v-else-if="scope.row.priceStatus === 'UNPRICED'" type="danger" size="mini">未定价</el-tag>
            <el-tag v-else type="info" size="mini">编辑中</el-tag>
          </template>
        </el-table-column>
      </el-table>

      <div slot="footer" class="dialog-footer">
        <el-button @click="quickDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="quickDialog.submitLoading" @click="submitQuickList">定价上架</el-button>
      </div>
    </el-dialog>
    <el-dialog
      title="磨损定价"
      :visible.sync="wearDialog.visible"
      width="740px"
      append-to-body
      :close-on-click-modal="false"
    >
      <el-collapse v-model="wearDialog.activeSections" class="wear-collapse">
        <el-collapse-item title="设置磨损区间（可展开/收缩）" name="range">
          <el-form inline class="quick-form">
            <el-form-item label="磨损区间">
              <el-input-number
                v-model="wearDialog.inputMin"
                :min="0"
                :max="1"
                :step="0.01"
                :precision="2"
                size="small"
                controls-position="right"
              />
              <span class="range-sep">~</span>
              <el-input-number
                v-model="wearDialog.inputMax"
                :min="0"
                :max="1"
                :step="0.01"
                :precision="2"
                size="small"
                controls-position="right"
              />
              <el-button size="small" type="primary" plain @click="addWearRange">添加</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="wearDialog.ranges" border size="small" max-height="220">
            <el-table-column type="index" width="60" label="#" align="center" />
            <el-table-column label="最小磨损" prop="wearMin" align="center" />
            <el-table-column label="最大磨损" prop="wearMax" align="center" />
            <el-table-column label="操作" width="100" align="center">
              <template slot-scope="scope">
                <el-button type="text" size="mini" @click="removeWearRange(scope.$index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-collapse-item>
      </el-collapse>

      <el-form inline class="quick-form">
        <el-form-item label="压价值">
          <el-input-number
            v-model="wearDialog.pressurePrice"
            :min="0"
            :step="0.01"
            :precision="2"
            size="small"
            controls-position="right"
          />
        </el-form-item>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button :loading="wearDialog.saving" @click="saveWearRule">保存规则</el-button>
        <el-button type="primary" :loading="wearDialog.pricing" @click="startWearPricing">开始定价</el-button>
      </div>
    </el-dialog>
    <el-dialog
      title="手动上架运行日志"
      :visible.sync="logDialog.visible"
      width="980px"
      append-to-body
      :close-on-click-modal="false"
      @close="onLogDialogClose"
    >
      <div class="log-toolbar">
        <el-button size="mini" icon="el-icon-refresh" :loading="logDialog.loading" @click="refreshManualLog">
          刷新日志
        </el-button>
      </div>
      <div ref="manualLogContainer" class="manual-log-box">
        <pre class="manual-log-text">{{ logDialog.text || "暂无日志" }}</pre>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="logDialog.visible = false">关闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listSteamAccount } from "@/api/csgo/steamAccount"
import {
  listManualListing,
  getManualItemOptions,
  syncManualInventory,
  readBuffManualListing,
  readUuManualListing,
  priceByWearManual,
  quickListManual,
  quickUnlistManual,
  getManualListingLog,
  getManualQuickOptions,
  getManualWearRule,
  saveManualWearRule,
  getManualPurchasePrice
} from "@/api/csgo/listing"

const WEAR_RANGE_OPTIONS = [
  "0-0.01", "0.01-0.02", "0.02-0.03", "0.03-0.04", "0.04-0.07",
  "0.07-0.08", "0.08-0.09", "0.09-0.10", "0.10-0.11", "0.11-0.15",
  "0.15-0.18", "0.18-0.21", "0.21-0.24", "0.24-0.27", "0.27-0.38",
  "0.38-0.39", "0.39-0.40", "0.40-0.41", "0.41-0.42", "0.42-0.45",
  "0.45-0.50", "0.50-0.63", "0.63-0.76", "0.76-0.90", "0.90-1.00"
]

export default {
  name: "ListingManual",
  data() {
    return {
      loading: false,
      total: 0,
      inventoryList: [],
      selectedRows: [],
      selectedIds: [],
      steamAccountOptions: [],
      itemOptions: [],
      itemOptionsLoading: false,
      queryParams: {
        pageNum: 1,
        pageSize: 50,
        steamAccountId: undefined,
        goodsName: undefined,
        goodsItemName: undefined,
        tradeStatus: undefined,
        listingStatus: undefined,
        wearRange: undefined,
        wearSort: undefined
      },
      wearRangeOptions: WEAR_RANGE_OPTIONS,
      actionLoading: {
        sync: false,
        buff: false,
        uu: false,
        quickUnlist: false
      },
      suppressAutoFilter: false,
      goodsNameFilterTimer: null,
      syncCooldownSeconds: 0,
      syncCooldownTimer: null,
      quickDialog: {
        visible: false,
        platform: "BUFF",
        platformAccounts: [],
        platformAccountId: undefined,
        remark: "",
        quickPriceInput: undefined,
        rows: [],
        submitLoading: false
      },
      wearDialog: {
        visible: false,
        activeSections: ["range"],
        inputMin: 0,
        inputMax: 1,
        pressurePrice: 0.01,
        ranges: [],
        saving: false,
        pricing: false
      },
      logDialog: {
        visible: false,
        loading: false,
        text: "",
        timer: null
      }
    }
  },
  computed: {
    currentLoginStatus() {
      if (!this.queryParams.steamAccountId) {
        return { label: "未选择账号", type: "info" }
      }
      const target = this.steamAccountOptions.find(item => item.value === this.queryParams.steamAccountId)
      if (!target) {
        return { label: "未知", type: "info" }
      }
      return target.status === "0" ? { label: "有效", type: "success" } : { label: "失效", type: "danger" }
    },
    syncButtonText() {
      return this.syncCooldownSeconds > 0 ? ("同步库存(" + this.syncCooldownSeconds + "s)") : "同步库存"
    }
  },
  created() {
    this.loadSteamAccountOptions().finally(() => {
      this.loadItemOptions()
      this.getList()
    })
  },
  beforeDestroy() {
    if (this.goodsNameFilterTimer) {
      clearTimeout(this.goodsNameFilterTimer)
      this.goodsNameFilterTimer = null
    }
    this.stopLogPolling()
    this.stopSyncCooldown()
  },
  methods: {
    loadSteamAccountOptions() {
      return listSteamAccount({ pageNum: 1, pageSize: 9999 })
        .then(response => {
          const rows = response.rows || []
          this.steamAccountOptions = rows.map(item => ({
            value: item.accountId,
            label: item.steamNickname ? (item.steamUsername + " (" + item.steamNickname + ")") : item.steamUsername,
            status: item.status
          }))
          if (!this.queryParams.steamAccountId && this.steamAccountOptions.length) {
            const firstValid = this.steamAccountOptions.find(item => item.status === "0") || this.steamAccountOptions[0]
            this.queryParams.steamAccountId = firstValid.value
          }
        })
        .catch(() => {
          this.steamAccountOptions = []
        })
    },
    getList() {
      if (!this.queryParams.steamAccountId) {
        this.inventoryList = []
        this.total = 0
        return
      }
      this.loading = true
      listManualListing(this.queryParams)
        .then(response => {
          const rows = response.rows || []
          this.inventoryList = rows.map(item => ({
            ...item,
            stickerItems: this.parseAttachmentItems(item.stickerItemsJson),
            keychainItems: this.parseAttachmentItems(item.keychainItemsJson)
          }))
          this.total = response.total || 0
        })
        .catch(() => {
          this.inventoryList = []
          this.total = 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || []
      this.selectedIds = (selection || []).map(item => item.inventoryId).filter(Boolean)
    },
    handleSteamAccountChange() {
      this.queryParams.pageNum = 1
      this.queryParams.goodsItemName = undefined
      this.selectedRows = []
      this.selectedIds = []
      this.loadItemOptions()
      this.getList()
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.loadItemOptions()
      this.getList()
    },
    handleFilterChange() {
      if (this.suppressAutoFilter) {
        return
      }
      this.handleQuery()
    },
    handleGoodsNameInput() {
      if (this.suppressAutoFilter) {
        return
      }
      if (this.goodsNameFilterTimer) {
        clearTimeout(this.goodsNameFilterTimer)
      }
      this.goodsNameFilterTimer = setTimeout(() => {
        this.goodsNameFilterTimer = null
        this.handleQuery()
      }, 300)
    },
    resetQuery() {
      this.suppressAutoFilter = true
      if (this.goodsNameFilterTimer) {
        clearTimeout(this.goodsNameFilterTimer)
        this.goodsNameFilterTimer = null
      }
      this.resetForm("queryForm")
      this.queryParams.pageNum = 1
      this.queryParams.pageSize = 50
      this.queryParams.wearSort = undefined
      this.loadItemOptions()
      this.$nextTick(() => {
        if (this.$refs.inventoryTable) {
          this.$refs.inventoryTable.clearSort()
        }
        this.suppressAutoFilter = false
      })
      this.getList()
    },
    handleSortChange({ prop, order }) {
      if (prop !== "wearValueNum") {
        return
      }
      this.queryParams.pageNum = 1
      if (order === "ascending") {
        this.queryParams.wearSort = "asc"
      } else if (order === "descending") {
        this.queryParams.wearSort = "desc"
      } else {
        this.queryParams.wearSort = undefined
      }
      this.getList()
    },
    loadItemOptions() {
      if (!this.queryParams.steamAccountId) {
        this.itemOptions = []
        return Promise.resolve([])
      }
      this.itemOptionsLoading = true
      return getManualItemOptions({
        steamAccountId: this.queryParams.steamAccountId,
        goodsName: this.queryParams.goodsName,
        tradeStatus: this.queryParams.tradeStatus,
        listingStatus: this.queryParams.listingStatus,
        wearRange: this.queryParams.wearRange
      })
        .then(response => {
          const list = Array.isArray(response.data) ? response.data : []
          this.itemOptions = list
          if (this.queryParams.goodsItemName && !this.itemOptions.includes(this.queryParams.goodsItemName)) {
            this.queryParams.goodsItemName = undefined
          }
          return list
        })
        .catch(() => {
          this.itemOptions = []
          return []
        })
        .finally(() => {
          this.itemOptionsLoading = false
        })
    },
    ensureSteamSelected() {
      if (this.queryParams.steamAccountId) {
        return true
      }
      this.$modal.msgWarning("请先选择STEAM账号")
      return false
    },
    handleSyncInventory() {
      if (!this.ensureSteamSelected()) {
        return
      }
      if (this.syncCooldownSeconds > 0) {
        this.$modal.msgWarning("同步库存请在 " + this.syncCooldownSeconds + " 秒后重试")
        return
      }
      this.startSyncCooldown(20)
      this.actionLoading.sync = true
      syncManualInventory({ steamAccountId: this.queryParams.steamAccountId })
        .then(response => {
          const data = response.data || {}
          this.$modal.msgSuccess("同步成功")
          if (data.syncCooldownSec && Number(data.syncCooldownSec) > 0) {
            this.startSyncCooldown(Number(data.syncCooldownSec))
          }
          this.getList()
        })
        .finally(() => {
          this.actionLoading.sync = false
        })
    },
    handleReadBuff() {
      if (!this.ensureSteamSelected()) {
        return
      }
      this.actionLoading.buff = true
      readBuffManualListing({ steamAccountId: this.queryParams.steamAccountId })
        .then(() => {
          this.$modal.msgSuccess("读取BUFF上架请求已发送")
        })
        .finally(() => {
          this.actionLoading.buff = false
        })
    },
    handleReadUu() {
      if (!this.ensureSteamSelected()) {
        return
      }
      this.actionLoading.uu = true
      readUuManualListing({ steamAccountId: this.queryParams.steamAccountId })
        .then(() => {
          this.$modal.msgSuccess("读取UU上架请求已发送")
        })
        .finally(() => {
          this.actionLoading.uu = false
        })
    },
    handleQuickList() {
      if (!this.ensureSteamSelected()) {
        return
      }
      if (!this.selectedRows.length) {
        this.$modal.msgWarning("请先勾选需要上架的库存")
        return
      }
      this.openQuickDialog(this.selectedRows)
    },
    handleQuickUnlist() {
      if (!this.ensureSteamSelected()) {
        return
      }
      if (!this.selectedIds.length) {
        this.$modal.msgWarning("请先勾选需要下架的库存")
        return
      }
      this.actionLoading.quickUnlist = true
      quickUnlistManual({
        steamAccountId: this.queryParams.steamAccountId,
        inventoryIds: this.selectedIds
      })
        .then(() => {
          this.$modal.msgSuccess("快速下架请求已发送")
          this.getList()
        })
        .finally(() => {
          this.actionLoading.quickUnlist = false
        })
    },
    handleSingleList(row) {
      if (!this.ensureSteamSelected() || !row || !row.inventoryId) {
        return
      }
      this.openQuickDialog([row])
    },
    handleSingleUnlist(row) {
      if (!this.ensureSteamSelected() || !row || !row.inventoryId) {
        return
      }
      quickUnlistManual({
        steamAccountId: this.queryParams.steamAccountId,
        inventoryIds: [row.inventoryId]
      }).then(() => {
        this.$modal.msgSuccess("下架请求已发送")
        this.getList()
      })
    },
    openQuickDialog(rows) {
      this.quickDialog.rows = (rows || [])
        .filter(item => item && item.inventoryId)
        .map(item => ({
          inventoryId: item.inventoryId,
          iconUrl: item.iconUrl,
          goodsName: item.goodsName,
          wearValue: item.wearValue,
          purchasePrice: null,
          purchaseWearRaw: null,
          finalPrice: item.buffSellPrice ? Number(item.buffSellPrice) : null,
          priceStatus: item.buffSellPrice ? "PRICED" : "EDITING",
          priceCandidates: []
        }))
      this.quickDialog.remark = ""
      this.quickDialog.quickPriceInput = undefined
      this.quickDialog.platform = "BUFF"
      this.quickDialog.visible = true
      this.loadQuickOptions()
      this.loadWearRule()
      this.loadPurchasePrice()
    },
    loadQuickOptions() {
      getManualQuickOptions({ steamAccountId: this.queryParams.steamAccountId }).then(response => {
        const data = response.data || {}
        this.quickDialog.platformAccounts = data.platformAccounts || []
        if (!this.quickDialog.platformAccountId && this.quickDialog.platformAccounts.length) {
          this.quickDialog.platformAccountId = this.quickDialog.platformAccounts[0].accountId
        }
      })
    },
    loadWearRule() {
      getManualWearRule({ steamAccountId: this.queryParams.steamAccountId }).then(response => {
        const data = response.data || {}
        this.wearDialog.pressurePrice = data.pressurePrice != null ? Number(data.pressurePrice) : 0.01
        const ranges = data.wearRanges || []
        this.wearDialog.ranges = ranges
          .map(item => ({
            wearMin: Number(item.wearMin),
            wearMax: Number(item.wearMax)
          }))
          .sort((a, b) => a.wearMin - b.wearMin || a.wearMax - b.wearMax)
      })
    },
    loadPurchasePrice() {
      if (!this.quickDialog.rows.length) {
        return
      }
      const payload = {
        steamAccountId: this.queryParams.steamAccountId,
        inventoryIds: this.quickDialog.rows.map(item => item.inventoryId)
      }
      getManualPurchasePrice(payload).then(response => {
        const data = response.data || {}
        const priceList = data.priceList || []
        const priceMap = {}
        priceList.forEach(item => {
          priceMap[item.inventoryId] = item
        })
        this.quickDialog.rows = this.quickDialog.rows.map(row => {
          const matched = priceMap[row.inventoryId]
          if (!matched) {
            return row
          }
          return {
            ...row,
            purchasePrice: matched.purchasePrice != null ? Number(matched.purchasePrice) : null,
            purchaseWearRaw: matched.purchaseWearRaw || null
          }
        })
      })
    },
    formatPlatformOption(item) {
      return (item.buffNickname || "-") + " (BUFF:" + (item.buffAccountId || "-") + " / 代理:" + (item.proxyDisplay || "-") + ")"
    },
    applyQuickPrice() {
      const price = Number(this.quickDialog.quickPriceInput)
      if (!price || price < 0.02) {
        this.$modal.msgWarning("请输入不低于0.02的价格")
        return
      }
      this.quickDialog.rows.forEach(item => {
        item.finalPrice = Number(price.toFixed(2))
        item.priceStatus = "PRICED"
      })
      this.$modal.msgSuccess("已将 " + this.quickDialog.rows.length + " 个物品设置为 " + price.toFixed(2))
    },
    onRowPriceChange(row) {
      row.priceStatus = row.finalPrice && Number(row.finalPrice) >= 0.02 ? "PRICED" : "UNPRICED"
    },
    addWearRange() {
      const min = Number(this.wearDialog.inputMin)
      const max = Number(this.wearDialog.inputMax)
      if (Number.isNaN(min) || Number.isNaN(max) || min < 0 || max > 1 || min >= max) {
        this.$modal.msgWarning("磨损区间设置无效")
        return
      }
      this.wearDialog.ranges.push({
        wearMin: Number(min.toFixed(2)),
        wearMax: Number(max.toFixed(2))
      })
      this.wearDialog.ranges.sort((a, b) => a.wearMin - b.wearMin || a.wearMax - b.wearMax)
    },
    removeWearRange(index) {
      this.wearDialog.ranges.splice(index, 1)
    },
    saveWearRule() {
      if (!this.wearDialog.ranges.length) {
        this.$modal.msgWarning("请至少添加一条磨损区间")
        return
      }
      this.wearDialog.saving = true
      saveManualWearRule({
        steamAccountId: this.queryParams.steamAccountId,
        pressurePrice: this.wearDialog.pressurePrice,
        wearRanges: this.wearDialog.ranges
      })
        .then(() => {
          this.$modal.msgSuccess("磨损规则已保存")
        })
        .finally(() => {
          this.wearDialog.saving = false
        })
    },
    startWearPricing() {
      if (!this.quickDialog.rows.length) {
        this.$modal.msgWarning("暂无可定价库存")
        return
      }
      if (!this.quickDialog.platformAccountId) {
        this.$modal.msgWarning("请选择上架账号")
        return
      }
      if (!this.wearDialog.ranges.length) {
        this.$modal.msgWarning("请先添加磨损区间")
        return
      }
      this.wearDialog.pricing = true
      const payload = {
        steamAccountId: this.queryParams.steamAccountId,
        platformAccountId: this.quickDialog.platformAccountId,
        inventoryIds: this.quickDialog.rows.map(item => item.inventoryId),
        pressurePrice: this.wearDialog.pressurePrice,
        wearRanges: this.wearDialog.ranges
      }
      saveManualWearRule({
        steamAccountId: this.queryParams.steamAccountId,
        pressurePrice: this.wearDialog.pressurePrice,
        wearRanges: this.wearDialog.ranges
      })
        .then(() => priceByWearManual(payload))
        .then(response => {
          const data = response.data || {}
          const pricingList = data.pricingList || []
          const pricingMap = {}
          pricingList.forEach(item => {
            pricingMap[item.inventoryId] = item
          })
          this.quickDialog.rows = this.quickDialog.rows.map(row => {
            const matched = pricingMap[row.inventoryId]
            if (!matched) {
              return row
            }
            return {
              ...row,
              finalPrice: matched.finalPrice != null ? Number(matched.finalPrice) : row.finalPrice,
              priceStatus: matched.priceStatus || row.priceStatus,
              priceCandidates: matched.priceCandidates || []
            }
          })
          this.wearDialog.visible = false
          this.$modal.msgSuccess("磨损定价完成：成功" + (data.successCount || 0) + "，失败" + (data.failedCount || 0))
        })
        .finally(() => {
          this.wearDialog.pricing = false
        })
    },
    removeUnpricedRows() {
      const before = this.quickDialog.rows.length
      this.quickDialog.rows = this.quickDialog.rows.filter(
        item => item.priceStatus !== "UNPRICED" && item.finalPrice && Number(item.finalPrice) >= 0.02
      )
      this.$modal.msgSuccess("已移除 " + (before - this.quickDialog.rows.length) + " 条未定价记录")
    },
    removeQuickRow(row) {
      if (!row || !row.inventoryId) {
        return
      }
      const before = this.quickDialog.rows.length
      this.quickDialog.rows = this.quickDialog.rows.filter(item => item.inventoryId !== row.inventoryId)
      const removed = before - this.quickDialog.rows.length
      if (removed > 0) {
        this.$modal.msgSuccess("已移除 1 条记录")
      }
    },
    submitQuickList() {
      if (!this.quickDialog.rows.length) {
        this.$modal.msgWarning("暂无可上架库存")
        return
      }
      if (!this.quickDialog.platformAccountId) {
        this.$modal.msgWarning("请选择上架账号")
        return
      }
      if (this.quickDialog.remark && /[\{\}\$]/.test(this.quickDialog.remark)) {
        this.$modal.msgWarning("上架备注只支持纯文本，不允许变量符号")
        return
      }
      const pricedRows = this.quickDialog.rows.filter(item => item.finalPrice && Number(item.finalPrice) >= 0.02)
      if (!pricedRows.length) {
        this.$modal.msgWarning("请先完成定价")
        return
      }
      this.quickDialog.submitLoading = true
      quickListManual({
        steamAccountId: this.queryParams.steamAccountId,
        platformAccountId: this.quickDialog.platformAccountId,
        remark: this.quickDialog.remark,
        pricingList: pricedRows.map(item => ({
          inventoryId: item.inventoryId,
          finalPrice: item.finalPrice
        }))
      })
        .then(response => {
          const data = response.data || {}
          this.$modal.msgSuccess("上架完成：成功" + (data.successCount || 0) + "，失败" + (data.failedCount || 0))
          this.quickDialog.visible = false
          this.getList()
        })
        .finally(() => {
          this.quickDialog.submitLoading = false
        })
    },
    formatMoney(value) {
      if (value === undefined || value === null || value === "") {
        return "-"
      }
      const num = Number(value)
      return Number.isNaN(num) ? "-" : num.toFixed(2)
    },
    parseAttachmentItems(raw) {
      if (!raw) {
        return []
      }
      if (Array.isArray(raw)) {
        return raw
      }
      try {
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list : []
      } catch (e) {
        return []
      }
    },
    formatPriceCandidates(candidates) {
      if (!Array.isArray(candidates) || !candidates.length) {
        return "-"
      }
      return candidates.slice(0, 5).map(item => (item.price + "x" + item.count)).join(" | ")
    },
    normalizeCandidateList(candidates) {
      if (!Array.isArray(candidates) || !candidates.length) {
        return []
      }
      return candidates.slice(0, 5).map(item => {
        const price = Number(item && item.price)
        const count = Number(item && item.count)
        const hasPrice = !Number.isNaN(price) && price > 0
        const hasCount = !Number.isNaN(count) && count > 0
        const label = hasPrice
          ? (hasCount ? (price.toFixed(2) + " x " + count) : price.toFixed(2))
          : "-"
        return {
          price: hasPrice ? Number(price.toFixed(2)) : null,
          count: hasCount ? count : null,
          label
        }
      }).filter(item => item.price !== null)
    },
    applyCandidatePrice(row, candidate) {
      if (!row || !candidate || candidate.price === null || candidate.price === undefined) {
        return
      }
      row.finalPrice = Number(candidate.price)
      row.priceStatus = row.finalPrice >= 0.02 ? "PRICED" : "UNPRICED"
    },
    profitRaw(row) {
      const sellPrice = Number(row.finalPrice)
      const costPrice = Number(row.purchasePrice)
      if (Number.isNaN(sellPrice) || Number.isNaN(costPrice) || costPrice <= 0) {
        return null
      }
      return sellPrice * 0.975 * 0.99 - costPrice
    },
    profitRateRaw(row) {
      const profit = this.profitRaw(row)
      const costPrice = Number(row.purchasePrice)
      if (profit === null || Number.isNaN(costPrice) || costPrice <= 0) {
        return null
      }
      return (profit / costPrice) * 100
    },
    formatProfit(row) {
      const profit = this.profitRaw(row)
      if (profit === null) {
        return "-"
      }
      const rate = this.profitRateRaw(row)
      const profitText = (profit >= 0 ? "+" : "") + profit.toFixed(2)
      if (rate === null) {
        return profitText
      }
      return profitText + " (" + (rate >= 0 ? "+" : "") + rate.toFixed(2) + "%)"
    },
    profitClass(row) {
      const profit = this.profitRaw(row)
      if (profit === null) {
        return ""
      }
      if (profit > 0) {
        return "profit-positive"
      }
      if (profit < 0) {
        return "profit-negative"
      }
      return ""
    },
    tradeChipClass(row) {
      if (!row) {
        return ""
      }
      const label = String(row.tradeStatusLabel || "")
      const isTradeableByLabel = (label.indexOf("可出售") >= 0 || label.indexOf("可交易") >= 0) &&
        label.indexOf("不可出售") < 0 && label.indexOf("不可交易") < 0
      if (row.tradeStatus === "TRADEABLE" || isTradeableByLabel) {
        return "tradeable"
      }
      if (row.tradeStatus === "COOLDOWN" || label.indexOf("冷却") >= 0 || label.indexOf("天") >= 0) {
        return "cooldown"
      }
      return "locked"
    },
    isBuffListed(row) {
      const listingStatus = String((row && row.listingStatus) || "").toUpperCase()
      if (listingStatus) {
        return listingStatus === "BUFF_LISTED" || listingStatus === "BOTH_LISTED"
      }
      const listedPlatforms = String((row && row.listedPlatforms) || "").toUpperCase()
      return listedPlatforms.indexOf("BUFF") >= 0
    },
    openLogDialog() {
      this.logDialog.visible = true
      this.refreshManualLog()
      this.startLogPolling()
    },
    onLogDialogClose() {
      this.stopLogPolling()
    },
    refreshManualLog() {
      this.logDialog.loading = true
      getManualListingLog({ limit: 800 })
        .then(response => {
          const lines = ((response || {}).data || {}).lines || []
          this.logDialog.text = lines.join("\n")
          this.$nextTick(() => {
            const el = this.$refs.manualLogContainer
            if (el) {
              el.scrollTop = el.scrollHeight
            }
          })
        })
        .finally(() => {
          this.logDialog.loading = false
        })
    },
    startLogPolling() {
      this.stopLogPolling()
      this.logDialog.timer = setInterval(() => {
        if (this.logDialog.visible) {
          this.refreshManualLog()
        }
      }, 2000)
    },
    stopLogPolling() {
      if (this.logDialog.timer) {
        clearInterval(this.logDialog.timer)
        this.logDialog.timer = null
      }
    },
    startSyncCooldown(sec = 20) {
      const seconds = Number(sec) > 0 ? Number(sec) : 20
      this.stopSyncCooldown()
      this.syncCooldownSeconds = seconds
      this.syncCooldownTimer = setInterval(() => {
        if (this.syncCooldownSeconds <= 1) {
          this.stopSyncCooldown()
        } else {
          this.syncCooldownSeconds -= 1
        }
      }, 1000)
    },
    stopSyncCooldown() {
      if (this.syncCooldownTimer) {
        clearInterval(this.syncCooldownTimer)
        this.syncCooldownTimer = null
      }
      this.syncCooldownSeconds = 0
    },
    formatListedPlatforms(platforms) {
      return platforms && platforms !== "-" && platforms !== "UNLISTED" ? platforms : "未上架"
    }
  }
}
</script>

<style scoped>
.query-form {
  margin-bottom: 8px;
}

.query-form .el-form-item__label {
  white-space: nowrap;
  font-size: 13px;
  color: #606266;
}

.query-form .el-form-item {
  margin-bottom: 10px;
}

.compact-filter-select {
  width: 100%;
  min-width: 120px;
}

.filter-actions {
  display: flex;
  align-items: center;
}

.filter-actions .el-button + .el-button {
  margin-left: 5px;
}

.manual-table .el-table__cell {
  border-right: 1px solid #ebeef5;
}

.manual-table .el-table__cell:last-child {
  border-right: 0;
}

.item-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.item-thumb {
  width: 34px;
  height: 34px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.wear-chip {
  display: inline-block;
  background: #f2f3f5;
  color: #606266;
  border-radius: 4px;
  padding: 3px 8px;
  line-height: 1.2;
}

.trade-chip {
  display: inline-block;
  border-radius: 4px;
  padding: 3px 8px;
  line-height: 1.2;
}

.trade-chip.tradeable {
  background: #e8f6ee;
  color: #2d8a4e;
}

.trade-chip.cooldown {
  background: #fff4df;
  color: #b8821e;
}

.trade-chip.locked {
  background: #f2f3f5;
  color: #909399;
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}

.attachment-item {
  width: 56px;
  text-align: center;
}

.attachment-thumb {
  width: 34px;
  height: 34px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.attachment-price {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.2;
  color: #606266;
  white-space: nowrap;
}

.listed-chip {
  display: inline-block;
  border-radius: 4px;
  padding: 3px 8px;
  line-height: 1.2;
}

.listed-chip.listed {
  background: #e8f3ff;
  color: #3a79d8;
}

.action-btn {
  min-width: 52px;
  border-color: #4ea86f;
  background: #4ea86f;
  color: #fff;
  padding: 5px 12px;
}

.action-btn:hover,
.action-btn:focus {
  border-color: #42935f;
  background: #42935f;
  color: #fff;
}

.quick-form {
  margin-bottom: 8px;
}

.range-sep {
  margin: 0 8px;
  color: #909399;
}

.quick-dialog-table .el-table__cell {
  border-right: 1px solid #ebeef5;
}

.quick-dialog-table .el-table__cell:last-child {
  border-right: 0;
}

.quick-item-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.quick-item-thumb {
  width: 34px;
  height: 34px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
  flex: 0 0 auto;
}

.quick-item-name {
  min-width: 0;
}

.no-wrap {
  white-space: nowrap;
}

.candidate-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.candidate-btn {
  margin: 0 !important;
  border-color: #d3e2ff;
  background: #edf4ff;
  color: #2f64c6;
  padding: 4px 8px;
}

.candidate-btn:hover,
.candidate-btn:focus {
  border-color: #bfd5ff;
  background: #dfeeff;
  color: #2454ae;
}

.profit-positive {
  color: #f56c6c;
  font-weight: 600;
}

.profit-negative {
  color: #67c23a;
  font-weight: 600;
}

.log-toolbar,
.wear-collapse {
  margin-bottom: 8px;
}

.manual-log-box {
  background: #111;
  border: 1px solid #2d2d2d;
  border-radius: 4px;
  height: 460px;
  overflow: auto;
  padding: 8px 10px;
}

.manual-log-text {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 12px;
  line-height: 1.6;
  font-family: Consolas, "Courier New", monospace;
  color: #8ad08a;
}
</style>
