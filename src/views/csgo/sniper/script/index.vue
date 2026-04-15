<template>
  <div class="app-container">
    <el-form :model="queryParams" inline>
      <el-form-item>
        <el-input
          v-model.trim="queryParams.scriptName"
          placeholder="请输入脚本名称"
          clearable
          style="width: 220px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleQuery">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
        <el-button
          type="success"
          size="mini"
          icon="el-icon-plus"
          v-hasPermi="['csgo:sniperScript:add']"
          @click="openDialog()"
        >新增脚本</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column label="ID" prop="scriptId" width="80" align="center" />
      <el-table-column label="脚本名称" prop="scriptName" min-width="150" show-overflow-tooltip />
      <el-table-column label="扫货账号数" prop="scanAccountCount" width="100" align="center" />
      <el-table-column label="已购数量" prop="purchasedCount" width="100" align="center" />
      <el-table-column label="购买账号" prop="buyAccountName" min-width="140" show-overflow-tooltip />
      <el-table-column label="启动状态" width="120" align="center">
        <template slot-scope="scope">
          <el-switch :value="String(scope.row.startupEnabled) === '1'" @change="v => handleToggle(scope.row, v)" />
        </template>
      </el-table-column>
      <el-table-column label="运行状态" min-width="220" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-tag :type="runStatusType(scope.row.runningStatus)">{{ runStatusText(scope.row.runningStatus) }}</el-tag>
          <div v-if="scope.row.lastError" class="err-text">{{ scope.row.lastError }}</div>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remark" min-width="160" show-overflow-tooltip />
      <el-table-column label="操作" width="150" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button type="text" size="mini" @click="openDialog(scope.row)">编辑</el-button>
          <el-button type="text" size="mini" @click="openLog(scope.row)">日志</el-button>
          <el-button type="text" size="mini" @click="handleRemove(scope.row)">删除</el-button>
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
      :title="form.scriptId ? '编辑脚本' : '新增脚本'"
      :visible.sync="dialog.open"
      width="780px"
      append-to-body
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="脚本名称" prop="scriptName">
          <el-input v-model.trim="form.scriptName" maxlength="64" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="扫货开始时间">
              <el-time-picker
                v-model="form.scanTimeStart"
                value-format="HH:mm"
                format="HH:mm"
                placeholder="可为空"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="扫货结束时间">
              <el-time-picker
                v-model="form.scanTimeEnd"
                value-format="HH:mm"
                format="HH:mm"
                placeholder="可为空"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="购买账号" prop="buyAccountId">
          <el-select v-model="form.buyAccountId" filterable clearable style="width: 100%">
            <el-option v-for="acc in accountOptions.buyAccounts" :key="acc.accountId" :label="acc.label" :value="acc.accountId" />
          </el-select>
        </el-form-item>
        <el-form-item label="扫货任务" prop="taskIds">
          <el-select v-model="form.taskIds" multiple filterable clearable style="width: 100%">
            <el-option v-for="item in taskOptions" :key="item.taskId" :label="item.taskName" :value="item.taskId" />
          </el-select>
        </el-form-item>
        <el-form-item label="扫货账号" prop="scanAccountIds">
          <el-select v-model="form.scanAccountIds" multiple filterable clearable style="width: 100%">
            <el-option v-for="acc in accountOptions.scanAccounts" :key="acc.accountId" :label="acc.label" :value="acc.accountId" />
          </el-select>
        </el-form-item>
        <el-form-item label="启动开关">
          <el-switch v-model="form.startupEnabled" active-value="1" inactive-value="0" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="dialog.submitting" @click="submitForm">确定</el-button>
        <el-button @click="dialog.open = false">取消</el-button>
      </div>
    </el-dialog>

    <el-dialog
      :title="`脚本日志 #${logDialog.scriptId || ''}`"
      :visible.sync="logDialog.open"
      width="980px"
      append-to-body
      :close-on-click-modal="false"
      @close="closeLog"
    >
      <div class="log-head">
        <span>总行数：{{ logDialog.total }}</span>
        <div class="log-actions">
          <el-button size="mini" :loading="logDialog.loading" @click="loadLog(false)">刷新</el-button>
          <el-button
            size="mini"
            type="danger"
            plain
            :loading="logDialog.clearing"
            v-hasPermi="['csgo:sniperScript:log']"
            @click="handleClearLog"
          >清空</el-button>
        </div>
      </div>
      <pre ref="scriptLogPanel" class="log-panel" @scroll.passive="handleLogScroll">{{ logDialog.lines.join('\n') }}</pre>
    </el-dialog>
  </div>
</template>

<script>
import { getToken } from "@/utils/auth"
import {
  listSniperScript,
  getSniperScript,
  addSniperScript,
  updateSniperScript,
  removeSniperScript,
  toggleSniperScript,
  listSniperScriptTaskOptions,
  listSniperScriptAccountOptions,
  getSniperScriptLog,
  clearSniperScriptLog
} from "@/api/csgo/sniperScript"

export default {
  name: "SniperScript",
  data() {
    return {
      loading: false,
      total: 0,
      list: [],
      taskOptions: [],
      accountOptions: { buyAccounts: [], scanAccounts: [] },
      queryParams: { pageNum: 1, pageSize: 20, scriptName: undefined },
      dialog: { open: false, submitting: false },
      form: this.buildForm(),
      rules: {
        scriptName: [{ required: true, message: "请输入脚本名称", trigger: "blur" }],
        buyAccountId: [{ required: true, message: "请选择购买账号", trigger: "change" }],
        taskIds: [{ required: true, type: "array", min: 1, message: "请至少选择一个扫货任务", trigger: "change" }],
        scanAccountIds: [{ required: true, type: "array", min: 1, message: "请至少选择一个扫货账号", trigger: "change" }]
      },
      logDialog: {
        open: false,
        scriptId: undefined,
        lines: [],
        total: 0,
        loading: false,
        clearing: false,
        controller: null,
        autoStickBottom: true
      }
    }
  },
  created() {
    this.getList()
    this.loadOptions()
  },
  methods: {
    buildForm() {
      return {
        scriptId: undefined,
        scriptName: "",
        scanTimeStart: "",
        scanTimeEnd: "",
        buyAccountId: undefined,
        taskIds: [],
        scanAccountIds: [],
        startupEnabled: "0",
        remark: ""
      }
    },
    loadOptions() {
      listSniperScriptTaskOptions().then(res => { this.taskOptions = Array.isArray(res.data) ? res.data : [] })
      listSniperScriptAccountOptions().then(res => {
        const data = res.data || {}
        this.accountOptions.buyAccounts = Array.isArray(data.buyAccounts) ? data.buyAccounts : []
        this.accountOptions.scanAccounts = Array.isArray(data.scanAccounts) ? data.scanAccounts : []
      })
    },
    getList() {
      this.loading = true
      listSniperScript(this.queryParams).then(res => {
        this.list = res.rows || []
        this.total = res.total || 0
      }).finally(() => { this.loading = false })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = { pageNum: 1, pageSize: 20, scriptName: undefined }
      this.getList()
    },
    openDialog(row) {
      this.dialog.open = true
      this.dialog.submitting = false
      this.form = this.buildForm()
      if (!row || !row.scriptId) return
      getSniperScript(row.scriptId).then(res => {
        const d = res.data || {}
        this.form.scriptId = d.scriptId
        this.form.scriptName = d.scriptName || ""
        this.form.scanTimeStart = d.scanTimeStart || ""
        this.form.scanTimeEnd = d.scanTimeEnd || ""
        this.form.buyAccountId = d.buyAccountId
        this.form.taskIds = Array.isArray(d.taskIds) ? d.taskIds : []
        this.form.scanAccountIds = Array.isArray(d.scanAccountIds) ? d.scanAccountIds : []
        this.form.startupEnabled = String(d.startupEnabled || "0")
        this.form.remark = d.remark || ""
      })
    },
    submitForm() {
      this.$refs.formRef.validate(valid => {
        if (!valid) return
        this.dialog.submitting = true
        const req = this.form.scriptId ? updateSniperScript(this.form) : addSniperScript(this.form)
        req.then(() => {
          this.$modal.msgSuccess(this.form.scriptId ? "修改成功" : "新增成功")
          this.dialog.open = false
          this.getList()
        }).finally(() => { this.dialog.submitting = false })
      })
    },
    handleToggle(row, on) {
      toggleSniperScript(row.scriptId, on ? "1" : "0").then(() => {
        this.$modal.msgSuccess("状态已更新")
        this.getList()
      })
    },
    handleRemove(row) {
      this.$modal.confirm("确认删除该脚本吗？").then(() => removeSniperScript(row.scriptId)).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    },
    runStatusText(status) {
      if (status === "RUNNING") return "运行中"
      if (status === "ERROR") return "异常"
      if (status === "STOPPED") return "已停止"
      return status || "-"
    },
    runStatusType(status) {
      if (status === "RUNNING") return "success"
      if (status === "ERROR") return "danger"
      return "info"
    },
    openLog(row) {
      this.logDialog.open = true
      this.logDialog.scriptId = row.scriptId
      this.logDialog.lines = []
      this.logDialog.total = 0
      this.logDialog.autoStickBottom = true
      this.loadLog(true)
      this.startLogStream()
    },
    closeLog() {
      if (this.logDialog.controller) {
        this.logDialog.controller.abort()
        this.logDialog.controller = null
      }
      this.logDialog.autoStickBottom = true
    },
    loadLog(forceBottom = false) {
      if (!this.logDialog.scriptId) return
      this.logDialog.loading = true
      getSniperScriptLog(this.logDialog.scriptId, 500).then(res => {
        const data = res.data || {}
        this.logDialog.lines = Array.isArray(data.lines) ? data.lines : []
        this.logDialog.total = data.total || this.logDialog.lines.length
        this.$nextTick(() => this.scrollLogToBottom(forceBottom))
      }).finally(() => { this.logDialog.loading = false })
    },
    handleClearLog() {
      if (!this.logDialog.scriptId) return
      this.$modal.confirm("确认清空当前脚本日志吗？").then(() => {
        this.logDialog.clearing = true
        return clearSniperScriptLog(this.logDialog.scriptId)
      }).then(() => {
        this.logDialog.lines = []
        this.logDialog.total = 0
        this.$modal.msgSuccess("日志已清空")
      }).catch(() => {}).finally(() => {
        this.logDialog.clearing = false
      })
    },
    startLogStream() {
      if (!this.logDialog.scriptId) return
      if (this.logDialog.controller) {
        this.logDialog.controller.abort()
      }
      const controller = new AbortController()
      this.logDialog.controller = controller
      fetch(`${process.env.VUE_APP_BASE_API}/csgo/sniper/script/stream/${this.logDialog.scriptId}`, {
        method: "GET",
        headers: { Authorization: getToken() ? `Bearer ${getToken()}` : "" },
        signal: controller.signal
      }).then(response => {
        if (!response.ok || !response.body) throw new Error("stream open failed")
        const reader = response.body.getReader()
        const decoder = new TextDecoder("utf-8")
        let buffer = ""
        const pump = () => reader.read().then(({ done, value }) => {
          if (done) return
          buffer += decoder.decode(value, { stream: true }).replace(/\r/g, "")
          let idx = buffer.indexOf("\n\n")
          while (idx >= 0) {
            const block = buffer.slice(0, idx)
            buffer = buffer.slice(idx + 2)
            this.parseLogBlock(block)
            idx = buffer.indexOf("\n\n")
          }
          return pump()
        })
        return pump()
      }).catch(() => {})
    },
    parseLogBlock(block) {
      if (!block) return
      let eventName = "message"
      const dataLines = []
      block.split("\n").forEach(line => {
        if (line.startsWith("event:")) eventName = line.slice(6).trim()
        if (line.startsWith("data:")) dataLines.push(line.slice(5).trim())
      })
      if (eventName !== "script_log" || !dataLines.length) return
      try {
        const payload = JSON.parse(dataLines.join("\n"))
        if (payload && payload.line) {
          this.logDialog.lines.push(payload.line)
          if (this.logDialog.lines.length > 1000) this.logDialog.lines.shift()
          this.logDialog.total += 1
          this.$nextTick(() => this.scrollLogToBottom(false))
        }
      } catch (e) {}
    },
    handleLogScroll() {
      const panel = this.$refs.scriptLogPanel
      if (!panel) return
      const distance = panel.scrollHeight - panel.scrollTop - panel.clientHeight
      this.logDialog.autoStickBottom = distance <= 24
    },
    scrollLogToBottom(forceBottom = false) {
      const panel = this.$refs.scriptLogPanel
      if (!panel) return
      if (!forceBottom && !this.logDialog.autoStickBottom) return
      panel.scrollTop = panel.scrollHeight
    }
  }
}
</script>

<style scoped>
.err-text { color: #f56c6c; font-size: 12px; margin-top: 4px; }
.log-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.log-actions { display: flex; gap: 8px; }
.log-panel { margin: 0; height: 440px; overflow: auto; background: #0f1720; color: #9fe870; border-radius: 6px; padding: 10px 12px; font-size: 12px; line-height: 1.55; }
</style>
