<template>
  <div class="app-container">
    <el-row :gutter="10" class="mb8">
      <el-col :span="6">
        <el-select v-model="queryParams.accountId" placeholder="选择BUFF昵称" size="mini" style="width: 100%" @change="handleAccountChange">
          <el-option
            v-for="item in accountOptions"
            :key="item.accountId"
            :label="item.buffNickname || item.buffAccountId"
            :value="item.accountId"
          />
        </el-select>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-refresh"
          size="mini"
          :loading="syncLoading"
          :disabled="!queryParams.accountId || syncLoading || cooldownSec > 0"
          @click="handleSync"
          v-hasPermi="['csgo:tradePurchase:sync']"
        >{{ cooldownSec > 0 ? `更新(${cooldownSec}s)` : "更新" }}</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="recordList">
      <el-table-column label="物品" align="left" prop="itemName" min-width="280" show-overflow-tooltip />
      <el-table-column label="磨损值" align="center" prop="wearRaw" min-width="150">
        <template slot-scope="scope">
          <span>{{ formatWear(scope.row.wearRaw || scope.row.wearValue) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="价格" align="center" prop="price" min-width="130">
        <template slot-scope="scope">
          <span>{{ formatPrice(scope.row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="平台" align="center" prop="platform" min-width="120" />
      <el-table-column label="时间" align="center" prop="tradeTime" min-width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.tradeTime) }}</span>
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
  </div>
</template>

<script>
import {
  listPurchaseRecord,
  syncPurchaseRecord,
  listTradeAccountOptions
} from "@/api/csgo/tradeRecord"

export default {
  name: "CsgoPurchaseRecord",
  data() {
    return {
      loading: false,
      syncLoading: false,
      cooldownSec: 0,
      cooldownTimer: undefined,
      total: 0,
      recordList: [],
      accountOptions: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        accountId: undefined
      }
    }
  },
  created() {
    this.loadAccountOptions()
  },
  beforeDestroy() {
    this.stopCooldown()
  },
  methods: {
    loadAccountOptions() {
      listTradeAccountOptions().then(response => {
        this.accountOptions = response.data || []
        if (!this.accountOptions.length) {
          this.recordList = []
          this.total = 0
          return
        }
        if (!this.queryParams.accountId) {
          this.queryParams.accountId = this.accountOptions[0].accountId
        }
        this.getList()
      })
    },
    getList() {
      if (!this.queryParams.accountId) {
        this.recordList = []
        this.total = 0
        return
      }
      this.loading = true
      listPurchaseRecord(this.queryParams).then(response => {
        this.recordList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleAccountChange() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    handleSync() {
      if (!this.queryParams.accountId) {
        this.$modal.msgWarning("请先选择BUFF账号")
        return
      }
      this.syncLoading = true
      syncPurchaseRecord(this.queryParams.accountId).then(response => {
        const data = response.data || {}
        const saved = data.savedCount || 0
        const pages = data.requestedPages || 0
        this.$modal.msgSuccess(`更新完成，保存${saved}条，读取${pages}页`)
        this.getList()
      }).finally(() => {
        this.syncLoading = false
        this.startCooldown(10)
      })
    },
    startCooldown(seconds) {
      this.stopCooldown()
      this.cooldownSec = seconds
      this.cooldownTimer = setInterval(() => {
        this.cooldownSec -= 1
        if (this.cooldownSec <= 0) {
          this.stopCooldown()
        }
      }, 1000)
    },
    stopCooldown() {
      if (this.cooldownTimer) {
        clearInterval(this.cooldownTimer)
        this.cooldownTimer = undefined
      }
      this.cooldownSec = 0
    },
    formatWear(value) {
      if (value === null || value === undefined || value === "") {
        return "-"
      }
      return String(value)
    },
    formatPrice(value) {
      if (value === null || value === undefined || value === "") {
        return "0.00"
      }
      return Number(value).toFixed(2)
    }
  }
}
</script>
