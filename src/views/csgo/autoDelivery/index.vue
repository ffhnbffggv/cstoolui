<template>
  <div class="app-container">
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['csgo:autoDelivery:add']"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['csgo:autoDelivery:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="taskList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="平台账号" align="center" min-width="250">
        <template slot-scope="scope">
          <div>{{ scope.row.platformBuffNickname || "-" }}</div>
          <div class="sub-text">BUFF ID: {{ scope.row.platformBuffAccountId || "-" }}</div>
        </template>
      </el-table-column>
      <el-table-column label="Steam账号" align="center" min-width="240">
        <template slot-scope="scope">
          <div>{{ scope.row.steamUsername || "-" }}</div>
          <div class="sub-text">{{ scope.row.steamNickname || "-" }}</div>
        </template>
      </el-table-column>
      <el-table-column label="平台代理" align="center" prop="platformProxyDisplay" min-width="160">
        <template slot-scope="scope">
          <span>{{ scope.row.platformProxyDisplay || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="轮询间隔" align="center" prop="pollInterval" width="120">
        <template slot-scope="scope">
          <span>{{ scope.row.pollInterval || 300 }}s</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">
            {{ scope.row.status === "0" ? "运行中" : "已停止" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最近启动" align="center" width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.lastStartTime) || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="280">
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.status !== '0'"
            size="mini"
            type="text"
            icon="el-icon-video-play"
            :loading="actionLoadingId === scope.row.taskId"
            @click="handleStart(scope.row)"
            v-hasPermi="['csgo:autoDelivery:start']"
          >开启</el-button>
          <el-button
            v-else
            size="mini"
            type="text"
            icon="el-icon-video-pause"
            :loading="actionLoadingId === scope.row.taskId"
            @click="handleStop(scope.row)"
            v-hasPermi="['csgo:autoDelivery:stop']"
          >停止</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-document"
            @click="handleViewLog(scope.row)"
            v-hasPermi="['csgo:autoDelivery:log']"
          >日志查看</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:autoDelivery:remove']"
          >删除</el-button>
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

    <el-dialog title="新增自动发货" :visible.sync="openAdd" width="640px" append-to-body :close-on-click-modal="false" @close="cancelAdd">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="平台账号" prop="platformAccountId">
          <el-select v-model="form.platformAccountId" placeholder="请选择平台账号（BUFF）" style="width: 100%">
            <el-option
              v-for="item in platformOptions"
              :key="item.accountId"
              :label="formatPlatformOption(item)"
              :value="item.accountId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="Steam账号" prop="steamAccountId">
          <el-select v-model="form.steamAccountId" placeholder="请选择Steam账号" style="width: 100%">
            <el-option
              v-for="item in steamOptions"
              :key="item.accountId"
              :label="formatSteamOption(item)"
              :value="item.accountId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="轮询间隔">
          <el-input :value="`${form.pollInterval || 300}s`" disabled />
          <div class="form-tip">默认配置与 Steamauto 一致：300 秒。</div>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="submitLoading" @click="submitForm">确定</el-button>
        <el-button @click="cancelAdd">取消</el-button>
      </div>
    </el-dialog>

    <el-dialog title="自动发货日志" :visible.sync="openLog" width="1035px" append-to-body :close-on-click-modal="false" @close="closeLogDialog">
      <div class="log-toolbar">
        <el-button size="mini" type="primary" plain icon="el-icon-refresh" :loading="logLoading" @click="loadLog">
          刷新
        </el-button>
        <span class="form-tip">运行状态：{{ logRunning ? "运行中" : "已停止" }}</span>
      </div>
      <el-input
        ref="logTextarea"
        class="log-textarea"
        v-model="logContent"
        type="textarea"
        :rows="22"
        readonly
        resize="none"
      />
      <div slot="footer" class="dialog-footer">
        <el-button @click="closeLogDialog">关闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listAutoDelivery,
  getAutoDeliveryOptions,
  addAutoDelivery,
  startAutoDelivery,
  stopAutoDelivery,
  getAutoDeliveryLog,
  delAutoDelivery
} from "@/api/csgo/autoDelivery"

export default {
  name: "AutoDelivery",
  data() {
    return {
      loading: true,
      total: 0,
      taskList: [],
      ids: [],
      multiple: true,
      actionLoadingId: undefined,
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      openAdd: false,
      submitLoading: false,
      platformOptions: [],
      steamOptions: [],
      form: {},
      rules: {
        platformAccountId: [
          { required: true, message: "平台账号不能为空", trigger: "change" }
        ],
        steamAccountId: [
          { required: true, message: "Steam账号不能为空", trigger: "change" }
        ]
      },
      openLog: false,
      currentLogTaskId: undefined,
      logContent: "",
      logLoading: false,
      logRunning: false,
      logTimer: undefined,
      logStickToBottom: true,
      logScrollElement: undefined
    }
  },
  created() {
    this.getList()
  },
  beforeDestroy() {
    this.stopLogPolling()
    this.unbindLogScroll()
  },
  methods: {
    getList() {
      this.loading = true
      listAutoDelivery(this.queryParams).then(response => {
        this.taskList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.taskId)
      this.multiple = !selection.length
    },
    handleAdd() {
      this.resetFormData()
      this.openAdd = true
      this.loadOptions()
    },
    resetFormData() {
      this.form = {
        platformAccountId: undefined,
        steamAccountId: undefined,
        pollInterval: 300
      }
      this.platformOptions = []
      this.steamOptions = []
      this.resetForm("form")
    },
    cancelAdd() {
      this.openAdd = false
      this.resetFormData()
    },
    loadOptions() {
      getAutoDeliveryOptions().then(response => {
        const data = response.data || {}
        this.platformOptions = data.platformAccounts || []
        this.steamOptions = data.steamAccounts || []
      })
    },
    formatPlatformOption(item) {
      const nickname = item.buffNickname || "-"
      const buffId = item.buffAccountId || "-"
      const proxy = item.proxyDisplay || "未绑定代理"
      return `${nickname}（BUFF:${buffId} / 代理:${proxy}）`
    },
    formatSteamOption(item) {
      const username = item.steamUsername || "-"
      const nickname = item.steamNickname || "-"
      return `${username}（${nickname}）`
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (!valid) {
          return
        }
        this.submitLoading = true
        addAutoDelivery(this.form).then(() => {
          this.$modal.msgSuccess("新增成功")
          this.openAdd = false
          this.getList()
        }).finally(() => {
          this.submitLoading = false
        })
      })
    },
    handleStart(row) {
      this.actionLoadingId = row.taskId
      startAutoDelivery(row.taskId).then(() => {
        this.$modal.msgSuccess("已开启自动发货")
        this.getList()
      }).finally(() => {
        this.actionLoadingId = undefined
      })
    },
    handleStop(row) {
      this.actionLoadingId = row.taskId
      stopAutoDelivery(row.taskId).then(() => {
        this.$modal.msgSuccess("已停止自动发货")
        this.getList()
      }).finally(() => {
        this.actionLoadingId = undefined
      })
    },
    handleDelete(row) {
      const taskIds = row && row.taskId ? row.taskId : this.ids
      this.$modal.confirm('是否确认删除自动发货任务编号为"' + taskIds + '"的数据项？').then(() => {
        return delAutoDelivery(taskIds)
      }).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    },
    handleViewLog(row) {
      this.openLog = true
      this.currentLogTaskId = row.taskId
      this.logContent = ""
      this.logStickToBottom = true
      this.loadLog(true)
      this.startLogPolling()
      this.$nextTick(() => {
        this.bindLogScroll()
        this.scrollLogToBottom()
      })
    },
    loadLog(forceStickToBottom = false) {
      if (!this.currentLogTaskId) {
        return
      }
      const shouldStickToBottom = forceStickToBottom || this.logStickToBottom || this.isLogNearBottom()
      this.logLoading = true
      getAutoDeliveryLog(this.currentLogTaskId, 500).then(response => {
        const data = response.data || {}
        const lines = data.lines || []
        this.logRunning = !!data.running
        this.logContent = Array.isArray(lines) ? lines.map(line => this.stripAnsiCodes(line)).join("\n") : ""
        this.$nextTick(() => {
          this.bindLogScroll()
          if (shouldStickToBottom) {
            this.scrollLogToBottom()
          }
        })
      }).finally(() => {
        this.logLoading = false
      })
    },
    startLogPolling() {
      this.stopLogPolling()
      this.logTimer = setInterval(() => {
        if (this.openLog && this.currentLogTaskId) {
          this.loadLog()
        }
      }, 5000)
    },
    stopLogPolling() {
      if (this.logTimer) {
        clearInterval(this.logTimer)
        this.logTimer = undefined
      }
    },
    stripAnsiCodes(line) {
      if (line === null || line === undefined) {
        return ""
      }
      return String(line).replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, "")
    },
    getLogTextareaElement() {
      const textareaComp = this.$refs.logTextarea
      if (!textareaComp || !textareaComp.$refs) {
        return null
      }
      return textareaComp.$refs.textarea || null
    },
    isLogNearBottom() {
      const textarea = this.getLogTextareaElement()
      if (!textarea) {
        return true
      }
      const distance = textarea.scrollHeight - textarea.scrollTop - textarea.clientHeight
      return distance <= 24
    },
    scrollLogToBottom() {
      const textarea = this.getLogTextareaElement()
      if (!textarea) {
        return
      }
      textarea.scrollTop = textarea.scrollHeight
      this.logStickToBottom = true
    },
    onLogScroll() {
      this.logStickToBottom = this.isLogNearBottom()
    },
    bindLogScroll() {
      const textarea = this.getLogTextareaElement()
      if (!textarea || this.logScrollElement === textarea) {
        return
      }
      this.unbindLogScroll()
      textarea.addEventListener("scroll", this.onLogScroll, { passive: true })
      this.logScrollElement = textarea
    },
    unbindLogScroll() {
      if (!this.logScrollElement) {
        return
      }
      this.logScrollElement.removeEventListener("scroll", this.onLogScroll)
      this.logScrollElement = undefined
    },
    closeLogDialog() {
      this.openLog = false
      this.currentLogTaskId = undefined
      this.logContent = ""
      this.logRunning = false
      this.stopLogPolling()
      this.unbindLogScroll()
    }
  }
}
</script>

<style scoped>
.sub-text {
  margin-top: 2px;
  color: #909399;
  font-size: 12px;
}

.form-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
}

.log-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.log-textarea /deep/ .el-textarea__inner {
  background: #0b0f0b;
  color: #1c8035;
  border-color: #1f2a1f;
  font-family: Consolas, "Courier New", monospace;
  line-height: 1.5;
}
</style>
