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
          v-hasPermi="['csgo:tradeSale:sync']"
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
      <el-table-column label="出售价" align="center" prop="price" min-width="130">
        <template slot-scope="scope">
          <span>{{ formatPrice(scope.row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="实际到账" align="center" min-width="130">
        <template slot-scope="scope">
          <span>{{ formatActualIncome(scope.row.actualIncome, scope.row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="利润" align="center" min-width="120">
        <template slot-scope="scope">
          <span :class="profitClass(scope.row.profitAmount)">{{ formatProfit(scope.row.profitAmount) }}</span>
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
  listSaleRecord,
  syncSaleRecord,
  listTradeAccountOptions
} from "@/api/csgo/tradeRecord"

export default {
  name: "CsgoSaleRecord",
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
      listSaleRecord(this.queryParams).then(response => {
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
      syncSaleRecord(this.queryParams.accountId).then(response => {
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
    },
    formatActualIncome(actualIncome, salePrice) {
      if (actualIncome !== null && actualIncome !== undefined && actualIncome !== "") {
        return Number(actualIncome).toFixed(2)
      }
      if (salePrice === null || salePrice === undefined || salePrice === "") {
        return "0.00"
      }
      return (Number(salePrice) * 0.985).toFixed(2)
    },
    formatProfit(value) {
      if (value === null || value === undefined || value === "") {
        return "-"
      }
      const num = Number(value)
      if (Number.isNaN(num)) {
        return "-"
      }
      if (num > 0) {
        return "+" + num.toFixed(2)
      }
      if (num < 0) {
        return num.toFixed(2)
      }
      return "0.00"
    },
    profitClass(value) {
      if (value === null || value === undefined || value === "") {
        return ""
      }
      const num = Number(value)
      if (Number.isNaN(num)) {
        return ""
      }
      if (num > 0) {
        return "profit-positive"
      }
      if (num < 0) {
        return "profit-negative"
      }
      return ""
    }
  }
}
</script>

<style lang="scss" scoped>
.profit-positive {
  color: #f56c6c;
  font-weight: 600;
}

.profit-negative {
  color: #67c23a;
  font-weight: 600;
}
</style>
