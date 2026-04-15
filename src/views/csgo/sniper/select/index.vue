<template>
  <div class="app-container">
    <el-form ref="queryForm" :model="queryParams" inline class="query-form">
      <el-form-item>
        <el-input
          v-model.trim="goodsLinkInput"
          placeholder="输入饰品链接，例如 https://buff.163.com/goods/45388?from=market#tab=selling"
          clearable
          style="width: 560px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="actionLoading.add" v-hasPermi="['csgo:sniperSelect:add']" @click="handleAdd">添加</el-button>
        <el-button type="success" plain :loading="actionLoading.sync" v-hasPermi="['csgo:sniperSelect:sync']" @click="handleSyncFavorites">同步收藏</el-button>
        <el-button plain @click="openLogDialog">调试日志</el-button>
      </el-form-item>
      <el-form-item>
        <el-input
          v-model.trim="queryParams.goodsName"
          placeholder="物品名称关键字"
          clearable
          style="width: 220px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-checkbox v-model="queryParams.onlyUnadded" true-label="1" false-label="" @change="handleQuery">只显示未添加</el-checkbox>
      </el-form-item>
      <el-form-item>
        <el-button size="mini" type="primary" icon="el-icon-search" @click="handleQuery">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border class="select-table">
      <el-table-column label="物品" min-width="260" show-overflow-tooltip>
        <template slot-scope="scope">
          <div class="item-cell">
            <img v-if="scope.row.iconUrl" class="item-thumb" :src="scope.row.iconUrl" alt="" />
            <div class="item-main">
              <span class="item-name">{{ scope.row.goodsName || scope.row.goodsId }}</span>
              <el-tag
                v-if="Number(scope.row.addedTaskCount || 0) > 0"
                size="mini"
                type="success"
                effect="plain"
              >已添加{{ Number(scope.row.addedTaskCount) > 1 ? `(${scope.row.addedTaskCount})` : '' }}</el-tag>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型" prop="itemType" min-width="108" align="center" show-overflow-tooltip />
      <el-table-column label="级别" prop="rarityName" min-width="86" align="center" show-overflow-tooltip />
      <el-table-column label="收藏品" prop="itemsetName" min-width="144" align="center" show-overflow-tooltip />
      <el-table-column label="价格" min-width="765" header-align="center">
        <template slot-scope="scope">
          <div class="price-grid">
            <div v-for="(item, idx) in parsePriceDetails(scope.row)" :key="idx" class="price-cell">
              <div class="range-line">{{ item.range_label || '-' }}</div>
              <div class="value-line" v-if="String(item.state || 'PENDING') === 'PENDING'">
                <i class="el-icon-loading" />
              </div>
              <div class="value-line" v-else-if="String(item.state || '').toUpperCase() === 'FAILED'">
                <span class="failed-text">失败</span>
              </div>
              <div class="value-line" v-else>
                <template v-if="isNormalRange(scope.row, item)">
                  <span>{{ formatMoney(item.floor_price) }}</span>
                </template>
                <template v-else>
                  <span>{{ formatMoney(item.floor_price) }}</span>
                  <span>/</span>
                  <span :class="profitClass(item.profit)">{{ formatSignedMoney(item.profit) }}</span>
                  <span>/</span>
                  <span :class="profitClass(item.profit)">{{ formatSignedRate(item.profit_rate) }}</span>
                </template>
              </div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="150" align="center">
        <template slot-scope="scope">
          <el-tag v-if="String(scope.row.syncStatus) === '0'" type="warning">读取中</el-tag>
          <el-tag v-else-if="String(scope.row.syncStatus) === '2'" type="danger">失败</el-tag>
          <el-tag v-else type="success">已完成</el-tag>
          <div class="sync-msg" v-if="scope.row.syncMessage">{{ scope.row.syncMessage }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="144" align="center" fixed="right">
        <template slot-scope="scope">
          <div class="op-stack">
            <el-button class="op-btn op-btn-refresh" size="mini" @click="handleRefresh(scope.row)">更新</el-button>
            <el-button class="op-btn op-btn-task" size="mini" @click="handleOpenTaskDialog(scope.row)">添加任务</el-button>
            <el-button class="op-btn op-btn-remove" size="mini" v-hasPermi="['csgo:sniperSelect:remove']" @click="handleRemove(scope.row)">删除</el-button>
          </div>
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

    <el-dialog title="选择同步收藏账号" :visible.sync="syncDialog.open" width="520px" append-to-body :close-on-click-modal="false">
      <el-form label-width="96px">
        <el-form-item label="BUFF账号">
          <el-select
            v-model="syncDialog.accountId"
            placeholder="请选择BUFF账号"
            filterable
            clearable
            :loading="syncDialog.loading"
            style="width: 100%"
          >
            <el-option
              v-for="item in syncDialog.options"
              :key="item.accountId"
              :label="formatSyncAccountLabel(item)"
              :value="item.accountId"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="actionLoading.sync" @click="submitSyncFavorites">确定同步</el-button>
        <el-button @click="syncDialog.open = false">取消</el-button>
      </div>
    </el-dialog>

    <el-dialog title="选品调试日志" :visible.sync="logDialog.open" width="980px" append-to-body :close-on-click-modal="false" @close="closeLogDialog">
      <div class="log-head">
        <span>总行数：{{ logDialog.total }}</span>
        <el-button size="mini" :loading="logDialog.loading" @click="loadLogs">刷新</el-button>
      </div>
      <pre class="log-panel">{{ logDialog.lines.join('\n') }}</pre>
    </el-dialog>

    <el-dialog title="添加至扫货任务" :visible.sync="taskDialog.open" width="760px" append-to-body :close-on-click-modal="false">
      <div v-if="taskDialog.row" class="task-item-head">
        <img v-if="taskDialog.row.iconUrl" class="task-item-thumb" :src="taskDialog.row.iconUrl" alt="" />
        <span>{{ taskDialog.row.goodsName }}</span>
      </div>

      <div v-if="taskDialog.row" class="price-grid dialog-grid">
        <div v-for="(item, idx) in parsePriceDetails(taskDialog.row)" :key="idx" class="price-cell">
          <div class="range-line">{{ item.range_label || '-' }}</div>
          <div class="value-line">
            <template v-if="isNormalRange(taskDialog.row, item)">
              <span>{{ formatMoney(item.floor_price) }}</span>
            </template>
            <template v-else>
              <span>{{ formatMoney(item.floor_price) }}</span>
              <span>/</span>
              <span :class="profitClass(item.profit)">{{ formatSignedMoney(item.profit) }}</span>
              <span>/</span>
              <span :class="profitClass(item.profit)">{{ formatSignedRate(item.profit_rate) }}</span>
            </template>
          </div>
        </div>
      </div>

      <el-form ref="taskForm" :model="taskDialog.form" :rules="taskDialog.rules" label-width="92px" class="task-form">
        <el-form-item label="任务名称" prop="taskName">
          <div class="task-name-row">
            <el-select v-model="taskDialog.form.taskName" placeholder="请选择任务名称" filterable style="flex: 1;">
              <el-option v-for="name in taskDialog.taskNames" :key="name" :label="name" :value="name" />
            </el-select>
            <el-button size="mini" @click="taskDialog.showNewTask = !taskDialog.showNewTask">新建</el-button>
          </div>
        </el-form-item>
        <el-form-item label="新任务名" v-if="taskDialog.showNewTask" prop="newTaskName">
          <el-input v-model.trim="taskDialog.form.newTaskName" placeholder="输入新任务名称" maxlength="64" show-word-limit />
        </el-form-item>
        <el-form-item label="磨损区间">
          <div class="wear-select-wrap">
            <el-checkbox-group v-model="taskDialog.form.wearSelections" class="wear-checkbox-group">
              <el-checkbox v-for="label in getTaskWearOptions(taskDialog.row)" :key="label" :label="label">{{ label }}</el-checkbox>
            </el-checkbox-group>
            <el-input
              v-model.trim="taskDialog.form.customWearRange"
              size="small"
              clearable
              placeholder="手动输入其他磨损区间，例如 0.13-0.17"
            />
          </div>
        </el-form-item>
        <el-form-item label="扫货价格" prop="buyPrice">
          <el-input-number v-model="taskDialog.form.buyPrice" :min="0" :step="0.01" :precision="2" controls-position="right" />
        </el-form-item>
        <el-form-item label="购买数量" prop="buyQuantity">
          <el-input-number v-model="taskDialog.form.buyQuantity" :min="1" :max="99999" controls-position="right" />
        </el-form-item>
        <el-form-item label="扫货间隔" prop="intervalSeconds">
          <el-input-number v-model="taskDialog.form.intervalSeconds" :min="1" :max="86400" controls-position="right" />
          <span class="form-unit">秒</span>
        </el-form-item>
        <el-form-item label="是否启用" prop="enabled">
          <el-switch v-model="taskDialog.form.enabled" active-value="1" inactive-value="0" />
        </el-form-item>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="taskDialog.submitting" @click="handleSubmitTask">确定</el-button>
        <el-button @click="taskDialog.open = false">取消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listSniperSelect,
  addSniperSelect,
  refreshSniperSelect,
  listSniperSyncAccounts,
  syncSniperFavorites,
  removeSniperSelect,
  getSniperSelectLog
} from "@/api/csgo/sniperSelect"
import {
  listSniperTaskNames,
  addSniperTaskFromSelect
} from "@/api/csgo/sniperTask"
import { getToken } from "@/utils/auth"

export default {
  name: "SniperSelect",
  data() {
    return {
      loading: false,
      total: 0,
      list: [],
      goodsLinkInput: "",
      actionLoading: {
        add: false,
        sync: false
      },
      syncDialog: {
        open: false,
        loading: false,
        accountId: undefined,
        options: []
      },
      logDialog: {
        open: false,
        loading: false,
        lines: [],
        total: 0,
        timer: undefined
      },
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        goodsName: undefined,
        onlyUnadded: ""
      },
      streamState: {
        controller: null,
        reconnectTimer: null,
        connecting: false,
        active: false
      },
      taskDialog: {
        open: false,
        row: null,
        taskNames: [],
        showNewTask: false,
        submitting: false,
        form: {
          taskName: "",
          newTaskName: "",
          wearSelections: [],
          customWearRange: "",
          buyPrice: 0,
          buyQuantity: 1,
          intervalSeconds: 5,
          enabled: "1"
        },
        rules: {
          buyPrice: [{ required: true, message: "请输入扫货价格", trigger: "change" }],
          buyQuantity: [{ required: true, message: "请输入购买数量", trigger: "change" }],
          intervalSeconds: [{ required: true, message: "请输入扫货间隔", trigger: "change" }]
        }
      }
    }
  },
  created() {
    this.getList()
    this.startStream()
  },
  beforeDestroy() {
    this.stopStream()
    this.closeLogDialog()
  },
  methods: {
    getList() {
      this.loading = true
      listSniperSelect(this.queryParams)
        .then(response => {
          this.list = response.rows || []
          this.total = response.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm("queryForm")
      this.queryParams.pageNum = 1
      this.queryParams.pageSize = 20
      this.queryParams.onlyUnadded = ""
      this.goodsLinkInput = ""
      this.getList()
    },
    handleAdd() {
      if (!this.goodsLinkInput) {
        this.$modal.msgWarning("请输入饰品链接")
        return
      }
      this.actionLoading.add = true
      addSniperSelect({ goodsLink: this.goodsLinkInput })
        .then(response => {
          const data = response.data || {}
          const selectId = data.selectId
          if (selectId) {
            this.ensureLocalRow(selectId, data)
          }
          if (data.cooldown) {
            this.$modal.msgWarning(`冷却中，剩余约 ${data.cooldownSeconds || 0} 秒`)
          } else {
            this.$modal.msgSuccess(data.syncMessage || `已处理：${data.goodsName || data.goodsId || ""}`)
          }
        })
        .finally(() => {
          this.actionLoading.add = false
        })
    },
    handleRefresh(row) {
      if (!row || !row.selectId) {
        return
      }
      refreshSniperSelect(row.selectId).then(response => {
        const data = response.data || {}
        row.syncStatus = "0"
        row.syncMessage = data.syncMessage || "已加入更新队列"
      })
    },
    handleSyncFavorites() {
      this.syncDialog.open = true
      this.syncDialog.accountId = undefined
      this.loadSyncAccountOptions()
    },
    loadSyncAccountOptions() {
      this.syncDialog.loading = true
      listSniperSyncAccounts()
        .then(response => {
          const options = Array.isArray(response.data) ? response.data : []
          this.syncDialog.options = options
          if (!this.syncDialog.accountId && options.length) {
            this.syncDialog.accountId = options[0].accountId
          }
        })
        .finally(() => {
          this.syncDialog.loading = false
        })
    },
    submitSyncFavorites() {
      if (!this.syncDialog.accountId) {
        this.$modal.msgWarning("请选择要同步的BUFF账号")
        return
      }
      this.actionLoading.sync = true
      syncSniperFavorites({ buffAccountId: this.syncDialog.accountId })
        .then(response => {
          const data = response.data || {}
          this.$modal.msgSuccess(
            `收藏同步已提交：队列${data.queueCount || 0}，缓存命中${data.cacheHitCount || 0}，过滤非枪械${data.nonWeaponSkipCount || 0}`
          )
          this.syncDialog.open = false
          this.getList()
        })
        .finally(() => {
          this.actionLoading.sync = false
        })
    },
    formatSyncAccountLabel(item) {
      if (!item) {
        return "-"
      }
      return item.label || `${item.buffNickname || "未命名账号"} (BUFF:${item.buffAccountId || "-"})`
    },
    handleRemove(row) {
      if (!row || !row.selectId) {
        return
      }
      this.$modal.confirm("确认删除该选品记录吗？").then(() => {
        return removeSniperSelect(row.selectId)
      }).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.list = this.list.filter(item => item.selectId !== row.selectId)
        this.total = Math.max(0, this.total - 1)
      }).catch(() => {})
    },
    ensureLocalRow(selectId, data) {
      const idx = this.list.findIndex(item => item.selectId === selectId)
      if (idx >= 0) {
        this.$set(this.list, idx, Object.assign({}, this.list[idx], data))
        return
      }
      const row = {
        selectId,
        goodsId: data.goodsId,
        goodsName: data.goodsName || data.goodsId,
        itemType: "",
        rarityName: "",
        itemsetName: "",
        iconUrl: data.iconUrl || "",
        normalRangeLabel: "",
        priceDetailJson: "[]",
        addedTaskCount: 0,
        syncStatus: data.syncStatus || "0",
        syncMessage: data.syncMessage || "等待读取"
      }
      this.list.unshift(row)
      this.total += 1
    },
    startStream() {
      if (this.streamState.connecting || this.streamState.active) {
        return
      }
      this.streamState.connecting = true
      const token = getToken()
      const controller = new AbortController()
      this.streamState.controller = controller
      fetch(`${process.env.VUE_APP_BASE_API}/csgo/sniper/select/stream`, {
        method: "GET",
        headers: {
          Authorization: token ? `Bearer ${token}` : ""
        },
        signal: controller.signal
      }).then(response => {
        if (!response.ok || !response.body) {
          throw new Error(`stream http ${response.status}`)
        }
        this.streamState.active = true
        this.streamState.connecting = false
        const reader = response.body.getReader()
        const decoder = new TextDecoder("utf-8")
        let buffer = ""
        const pump = () => reader.read().then(({ done, value }) => {
          if (done) {
            throw new Error("stream closed")
          }
          buffer += decoder.decode(value, { stream: true })
          buffer = buffer.replace(/\r/g, "")
          let idx = buffer.indexOf("\n\n")
          while (idx >= 0) {
            const block = buffer.slice(0, idx)
            buffer = buffer.slice(idx + 2)
            this.handleSseBlock(block)
            idx = buffer.indexOf("\n\n")
          }
          return pump()
        })
        return pump()
      }).catch(() => {
        this.streamState.active = false
        this.streamState.connecting = false
        this.scheduleStreamReconnect()
      })
    },
    stopStream() {
      this.streamState.active = false
      this.streamState.connecting = false
      if (this.streamState.controller) {
        try {
          this.streamState.controller.abort()
        } catch (e) {}
        this.streamState.controller = null
      }
      if (this.streamState.reconnectTimer) {
        clearTimeout(this.streamState.reconnectTimer)
        this.streamState.reconnectTimer = null
      }
    },
    scheduleStreamReconnect() {
      if (this.streamState.reconnectTimer) {
        return
      }
      this.streamState.reconnectTimer = setTimeout(() => {
        this.streamState.reconnectTimer = null
        this.startStream()
      }, 3000)
    },
    handleSseBlock(block) {
      if (!block) {
        return
      }
      const lines = block.split("\n")
      let eventName = "message"
      const dataLines = []
      lines.forEach(line => {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim()
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim())
        }
      })
      if (!dataLines.length) {
        return
      }
      const dataText = dataLines.join("\n")
      let payload = null
      try {
        payload = JSON.parse(dataText)
      } catch (e) {
        return
      }
      if (eventName === "sniper_update") {
        this.applyStreamRow(payload)
      } else if (eventName === "sniper_log") {
        this.appendLogFromStream(payload)
      }
    },
    applyStreamRow(payload) {
      if (!payload || payload.type !== "row_update" || !payload.row) {
        return
      }
      const row = payload.row
      const idx = this.list.findIndex(item => item.selectId === row.selectId)
      const hasActiveFilter = this.queryParams.onlyUnadded === "1" || !!String(this.queryParams.goodsName || "").trim()
      if (idx >= 0) {
        this.$set(this.list, idx, Object.assign({}, this.list[idx], row))
        return
      }
      if (hasActiveFilter) {
        return
      }
      this.list.unshift(row)
      this.total += 1
    },
    openLogDialog() {
      this.logDialog.open = true
      this.loadLogs()
      if (!this.logDialog.timer) {
        this.logDialog.timer = setInterval(() => {
          if (this.logDialog.open) {
            this.loadLogs()
          }
        }, 2000)
      }
    },
    closeLogDialog() {
      if (this.logDialog.timer) {
        clearInterval(this.logDialog.timer)
        this.logDialog.timer = undefined
      }
    },
    loadLogs() {
      if (!this.logDialog.open) {
        return
      }
      this.logDialog.loading = true
      getSniperSelectLog({ limit: 400 }).then(response => {
        const data = response.data || {}
        this.logDialog.lines = Array.isArray(data.lines) ? data.lines : []
        this.logDialog.total = data.total || 0
      }).finally(() => {
        this.logDialog.loading = false
      })
    },
    appendLogFromStream(payload) {
      if (!payload || payload.type !== "log" || !payload.line) {
        return
      }
      if (!this.logDialog.open) {
        return
      }
      this.logDialog.lines.push(payload.line)
      if (this.logDialog.lines.length > 400) {
        this.logDialog.lines.shift()
      }
      this.logDialog.total += 1
    },
    handleOpenTaskDialog(row) {
      if (!row || !row.selectId) {
        return
      }
      this.taskDialog.open = true
      this.taskDialog.row = row
      this.taskDialog.showNewTask = false
      const taskFloorPrice = row.normalFloorPrice
      this.taskDialog.form = {
        taskName: "",
        newTaskName: "",
        wearSelections: this.getTaskDefaultWearSelections(row),
        customWearRange: "",
        buyQuantity: 1,
        buyPrice: this.parsePrice(taskFloorPrice),
        intervalSeconds: 5,
        enabled: "1"
      }
      this.$nextTick(() => this.resetForm("taskForm"))
      listSniperTaskNames().then(response => {
        this.taskDialog.taskNames = Array.isArray(response.data) ? response.data : []
      })
    },
    handleSubmitTask() {
      if (!this.taskDialog.row) {
        return
      }
      this.$refs["taskForm"].validate(valid => {
        if (!valid) {
          return
        }
        if (!this.taskDialog.form.taskName && !this.taskDialog.form.newTaskName) {
          this.$modal.msgWarning("请选择任务名称或新建任务")
          return
        }
        this.taskDialog.submitting = true
        addSniperTaskFromSelect({
          selectId: this.taskDialog.row.selectId,
          taskName: this.taskDialog.form.taskName,
          newTaskName: this.taskDialog.form.newTaskName,
          wearSelections: this.buildTaskWearSelections(),
          customWearRange: this.normalizeCustomWearRange(this.taskDialog.form.customWearRange),
          buyPrice: this.taskDialog.form.buyPrice,
          buyQuantity: this.taskDialog.form.buyQuantity,
          intervalSeconds: this.taskDialog.form.intervalSeconds,
          enabled: this.taskDialog.form.enabled
        }).then(response => {
          const data = response.data || {}
          this.$modal.msgSuccess(data.updated ? "任务已更新" : "任务已添加")
          this.taskDialog.open = false
          this.getList()
        }).finally(() => {
          this.taskDialog.submitting = false
        })
      })
    },
    getTaskWearOptions(row) {
      const options = []
      this.parsePriceDetails(row).forEach(item => {
        const label = String(item.range_label || "").trim()
        if (label && label !== "-" && !options.includes(label)) {
          options.push(label)
        }
      })
      return options.slice(0, 5)
    },
    getTaskDefaultWearSelections(row) {
      const normal = String(row && row.normalRangeLabel ? row.normalRangeLabel : "").trim()
      if (normal) {
        return [normal]
      }
      const options = this.getTaskWearOptions(row)
      return options.length ? [options[0]] : []
    },
    normalizeCustomWearRange(value) {
      return String(value || "").replace(/\s+/g, "")
    },
    buildTaskWearSelections() {
      const selected = Array.isArray(this.taskDialog.form.wearSelections) ? this.taskDialog.form.wearSelections : []
      const clean = selected
        .map(v => String(v || "").trim())
        .filter(v => !!v && v !== "-")
      const custom = this.normalizeCustomWearRange(this.taskDialog.form.customWearRange)
      if (custom && !clean.includes(custom)) {
        clean.push(custom)
      }
      return clean
    },
    parsePrice(val) {
      const n = Number(val)
      return Number.isNaN(n) ? 0 : Number(n.toFixed(2))
    },
    parsePriceDetails(row) {
      if (!row) {
        return []
      }
      if (Array.isArray(row._priceDetails) && row._priceRaw === row.priceDetailJson) {
        return row._priceDetails
      }
      let details = []
      const raw = row.priceDetailJson
      if (raw) {
        try {
          details = typeof raw === "string" ? JSON.parse(raw) : raw
        } catch (e) {
          details = []
        }
      }
      if (!Array.isArray(details)) {
        details = []
      }
      details = details.map(item => {
        const floorRaw = item.floor_price !== undefined ? item.floor_price : item.floorPrice
        const floorNum = floorRaw === undefined || floorRaw === null || floorRaw === "" ? null : Number(floorRaw)
        const profit = item.profit
        const profitRate = item.profit_rate !== undefined ? item.profit_rate : item.profitRate
        return {
          range_label: (item.range_label !== undefined ? item.range_label : item.rangeLabel) || "-",
          floor_price: floorNum === null || Number.isNaN(floorNum) ? null : Number(floorNum.toFixed(2)),
          profit: profit === undefined || profit === null || profit === "" ? null : Number(profit),
          profit_rate: profitRate === undefined || profitRate === null || profitRate === "" ? null : Number(profitRate),
          state: String(item.state || "DONE").toUpperCase()
        }
      })
      const normalLabel = this.normalizeRangeLabel(row.normalRangeLabel)
      let normalFloor = null
      details.forEach(item => {
        if (this.isSameRangeLabel(item.range_label, normalLabel) && item.floor_price !== null && item.floor_price !== undefined) {
          normalFloor = Number(item.floor_price)
        }
      })
      if ((normalFloor === null || Number.isNaN(normalFloor)) && row.normalFloorPrice !== null && row.normalFloorPrice !== undefined) {
        const fallback = Number(row.normalFloorPrice)
        normalFloor = Number.isNaN(fallback) ? null : fallback
      }
      if (normalFloor !== null && !Number.isNaN(normalFloor) && normalFloor > 0) {
        details = details.map(item => {
          if (this.isSameRangeLabel(item.range_label, normalLabel)) {
            return {
              ...item,
              profit: null,
              profit_rate: null
            }
          }
          const floor = Number(item.floor_price)
          if (Number.isNaN(floor)) {
            return item
          }
          const needProfit = item.profit === null || item.profit === undefined || Number.isNaN(Number(item.profit))
          const needRate = item.profit_rate === null || item.profit_rate === undefined || Number.isNaN(Number(item.profit_rate))
          if (!needProfit && !needRate) {
            return item
          }
          const computedProfit = Number((floor * 0.975 * 0.99 - normalFloor).toFixed(2))
          const computedRate = Number(((computedProfit / normalFloor) * 100).toFixed(2))
          return {
            ...item,
            profit: needProfit ? computedProfit : Number(item.profit),
            profit_rate: needRate ? computedRate : Number(item.profit_rate)
          }
        })
      }
      while (details.length < 5) {
        details.push({ range_label: "-", floor_price: null, profit: null, profit_rate: null, state: "PENDING" })
      }
      row._priceDetails = details.slice(0, 5)
      row._priceRaw = row.priceDetailJson
      return row._priceDetails
    },
    isNormalRange(row, detail) {
      if (!row || !detail) {
        return false
      }
      return this.isSameRangeLabel(row.normalRangeLabel, detail.range_label)
    },
    isSameRangeLabel(a, b) {
      return this.normalizeRangeLabel(a) === this.normalizeRangeLabel(b)
    },
    normalizeRangeLabel(label) {
      const raw = String(label || "")
        .trim()
        .replace(/[\uFF5E~\u2014\u2013]/g, "-")
        .replace(/\s+/g, "")
      if (!raw || !raw.includes("-")) {
        return raw
      }
      const parts = raw.split("-")
      if (parts.length !== 2) {
        return raw
      }
      const min = Number(parts[0])
      const max = Number(parts[1])
      if (Number.isNaN(min) || Number.isNaN(max)) {
        return raw
      }
      return `${Number(min.toFixed(2)).toString()}-${Number(max.toFixed(2)).toString()}`
    },
    formatMoney(val) {
      if (val === null || val === undefined || val === "") {
        return "-"
      }
      const num = Number(val)
      return Number.isNaN(num) ? "-" : num.toFixed(2)
    },
    formatSignedMoney(val) {
      if (val === null || val === undefined || val === "") {
        return "-"
      }
      const num = Number(val)
      if (Number.isNaN(num)) {
        return "-"
      }
      return `${num > 0 ? "+" : ""}${num.toFixed(2)}`
    },
    formatSignedRate(val) {
      if (val === null || val === undefined || val === "") {
        return "-"
      }
      const num = Number(val)
      if (Number.isNaN(num)) {
        return "-"
      }
      return `${num > 0 ? "+" : ""}${num.toFixed(2)}%`
    },
    profitClass(val) {
      if (val === null || val === undefined || val === "") {
        return ""
      }
      const num = Number(val)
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

<style scoped>
.query-form {
  margin-bottom: 10px;
}

.item-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.item-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.item-name {
  display: inline-block;
}

.item-thumb {
  width: 32px;
  height: 32px;
  border-radius: 4px;
  object-fit: cover;
  border: 1px solid #ebeef5;
}

.price-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(136px, 1fr));
  gap: 6px;
}

.dialog-grid {
  margin-bottom: 16px;
}

.price-cell {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 6px 8px;
  min-height: 50px;
}

.range-line {
  font-size: 12px;
  color: #606266;
  margin-bottom: 4px;
  white-space: nowrap;
}

.value-line {
  font-size: 12px;
  color: #303133;
  line-height: 1.4;
  white-space: nowrap;
}

.sync-msg {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.op-stack {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.op-btn {
  width: 112px;
  margin: 0 !important;
  border: none;
  color: #fff;
}

.op-btn-refresh {
  background: #409eff;
}

.op-btn-task {
  background: #e6a23c;
}

.op-btn-remove {
  background: #f56c6c;
}

.op-btn:hover,
.op-btn:focus {
  color: #fff;
  opacity: 0.92;
}

.failed-text {
  color: #f56c6c;
  font-weight: 600;
}

.task-item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.task-item-thumb {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.task-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.task-form {
  margin-top: 8px;
}

.wear-select-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wear-checkbox-group {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  row-gap: 6px;
}

.form-unit {
  margin-left: 8px;
  color: #909399;
}

.profit-positive {
  color: #f56c6c;
  font-weight: 600;
}

.profit-negative {
  color: #67c23a;
  font-weight: 600;
}

.log-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.log-panel {
  margin: 0;
  height: 420px;
  overflow: auto;
  background: #0f1720;
  color: #9fe870;
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.55;
}
</style>
