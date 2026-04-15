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
          v-hasPermi="['csgo:buffAccount:add']"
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
          v-hasPermi="['csgo:buffAccount:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="accountList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="BUFF账号ID" align="center" prop="buffAccountId" min-width="160" />
      <el-table-column label="BUFF昵称" align="center" prop="buffNickname" min-width="160" />
      <el-table-column label="绑定手机" align="center" prop="bindMobile" min-width="140" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'danger'">
            {{ scope.row.status === "0" ? "有效" : "失效" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="账户余额" align="center" prop="accountBalance" width="120">
        <template slot-scope="scope">
          <span>{{ formatBalance(scope.row.accountBalance) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="代理" align="center" prop="proxyDisplay" min-width="180">
        <template slot-scope="scope">
          <span>{{ scope.row.proxyDisplay || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="360">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-refresh"
            :loading="refreshLoadingId === scope.row.accountId"
            @click="handleRefresh(scope.row)"
            v-hasPermi="['csgo:buffAccount:refresh']"
          >刷新</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleViewSteam(scope.row)"
            v-hasPermi="['csgo:buffAccount:steam']"
          >查看绑定Steam</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-setting"
            @click="handleBindProxy(scope.row)"
            v-hasPermi="['csgo:buffAccount:bindProxy']"
          >设置代理</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:buffAccount:remove']"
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

    <el-dialog title="添加BUFF账号" :visible.sync="openAdd" width="820px" append-to-body :close-on-click-modal="false">
      <el-steps :active="addStep - 1" finish-status="success" align-center class="mb16">
        <el-step title="选择代理" />
        <el-step title="授权信息" />
      </el-steps>

      <div v-show="addStep === 1">
        <el-form ref="proxyStepForm" :model="proxyStepForm" :rules="proxyStepRules" label-width="120px" class="add-form">
          <el-form-item label="选择代理" prop="proxyId">
            <el-select v-model="proxyStepForm.proxyId" placeholder="请选择已添加的代理" style="width: 100%">
              <el-option v-for="item in proxyOptions" :key="item.proxyId" :label="item.display" :value="item.proxyId" />
            </el-select>
          </el-form-item>
          <div v-if="!proxyOptions.length" class="form-tip">暂无可选代理，请先到“代理管理”添加代理。</div>
        </el-form>
      </div>

      <div v-show="addStep === 2">
        <el-form ref="addForm" :model="addForm" :rules="addRules" label-width="120px" class="add-form">
          <el-form-item label="已选代理">
            <el-input :value="selectedProxyDisplay" disabled />
          </el-form-item>
          <el-form-item label="APP扫码授权">
            <div class="scan-wrap">
              <div class="qr-placeholder">
                <span>二维码接入后展示</span>
              </div>
              <div class="scan-actions">
                <el-button size="mini" type="primary" plain :loading="resolveLoading" @click="resolveProfile(false)">
                  扫码后自动回填
                </el-button>
                <div class="form-tip">扫码成功后可自动补全 BUFF账号ID、BUFF昵称 和 session；也支持手动填写 session。</div>
              </div>
            </div>
          </el-form-item>
          <el-form-item label="BUFF账号ID">
            <el-input v-model="addForm.buffAccountId" disabled placeholder="扫码或session解析后自动填充" />
          </el-form-item>
          <el-form-item label="BUFF昵称">
            <el-input v-model="addForm.buffNickname" disabled placeholder="扫码或session解析后自动填充" />
          </el-form-item>
          <el-form-item label="session" prop="buffSession">
            <el-input
              v-model="addForm.buffSession"
              type="textarea"
              :rows="3"
              placeholder="扫码后自动填充，或手动粘贴session"
              maxlength="5000"
              @input="handleSessionInput"
            />
            <div class="mt8">
              <el-button size="mini" type="primary" :loading="resolveLoading" @click="resolveProfile(false)">
                从session自动补全账号信息
              </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="cancelAdd">取 消</el-button>
        <el-button v-if="addStep === 2" @click="prevAddStep">上一步</el-button>
        <el-button v-if="addStep === 1" type="primary" @click="nextAddStep">下一步</el-button>
        <el-button v-if="addStep === 2" type="primary" :loading="submitLoading" @click="submitAdd">确 定</el-button>
      </div>
    </el-dialog>

    <el-dialog title="查看绑定Steam" :visible.sync="openSteam" width="700px" append-to-body :close-on-click-modal="false">
      <el-table :data="steamList" v-loading="steamLoading">
        <el-table-column label="Steam ID" align="center" prop="steamId" min-width="220" />
        <el-table-column label="Steam昵称" align="center" prop="steamNickname" min-width="160" />
        <el-table-column label="绑定时间" align="center" prop="createTime" min-width="180">
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openSteam = false">关 闭</el-button>
      </div>
    </el-dialog>

    <el-dialog title="设置代理" :visible.sync="openProxy" width="520px" append-to-body :close-on-click-modal="false">
      <el-form ref="proxyForm" :model="proxyForm" :rules="proxyRules" label-width="90px">
        <el-form-item label="账号ID">
          <el-input v-model="proxyForm.buffAccountId" disabled />
        </el-form-item>
        <el-form-item label="代理" prop="proxyId">
          <el-select v-model="proxyForm.proxyId" placeholder="请选择已添加的代理" style="width: 100%">
            <el-option v-for="item in proxyOptions" :key="item.proxyId" :label="item.display" :value="item.proxyId" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitBindProxy">确 定</el-button>
        <el-button @click="openProxy = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listBuffAccount,
  addBuffAccount,
  delBuffAccount,
  refreshBuffAccount,
  listBuffAccountSteam,
  bindBuffAccountProxy,
  resolveBuffAccountProfile,
  startBuffQrLogin,
  pollBuffQrLogin
} from "@/api/csgo/buffAccount"
import { listProxy } from "@/api/csgo/proxy"

export default {
  name: "BuffAccount",
  data() {
    return {
      loading: true,
      total: 0,
      accountList: [],
      ids: [],
      multiple: true,
      refreshLoadingId: undefined,
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      openAdd: false,
      addStep: 1,
      proxyStepForm: {},
      addForm: {},
      resolveLoading: false,
      submitLoading: false,
      sessionResolveTimer: undefined,
      qrPollTimer: undefined,
      qrLogin: {
        loading: false,
        pollLoading: false,
        loginTicket: undefined,
        qrCode: undefined,
        qrContent: undefined,
        status: "IDLE",
        message: ""
      },
      addRules: {
        buffSession: [
          { required: true, message: "session不能为空", trigger: "blur" }
        ]
      },
      proxyStepRules: {
        proxyId: [
          { required: true, message: "请选择代理", trigger: "change" }
        ]
      },
      openSteam: false,
      steamLoading: false,
      steamList: [],
      openProxy: false,
      proxyForm: {},
      proxyOptions: [],
      proxyRules: {
        proxyId: [
          { required: true, message: "请选择代理", trigger: "change" }
        ]
      }
    }
  },
  computed: {
    selectedProxyDisplay() {
      const target = this.proxyOptions.find(item => item.proxyId === this.addForm.proxyId)
      return target ? target.display : "-"
    }
  },
  created() {
    this.getList()
  },
  beforeDestroy() {
    this.stopQrPolling()
    if (this.sessionResolveTimer) {
      clearTimeout(this.sessionResolveTimer)
      this.sessionResolveTimer = undefined
    }
  },
  methods: {
    getList() {
      this.loading = true
      listBuffAccount(this.queryParams).then(response => {
        this.accountList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    formatBalance(val) {
      if (val === null || val === undefined || val === "") {
        return "0.00"
      }
      return Number(val).toFixed(2)
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.accountId)
      this.multiple = !selection.length
    },
    resetAddState() {
      this.stopQrPolling()
      this.addStep = 1
      this.proxyStepForm = {
        proxyId: undefined
      }
      this.addForm = {
        proxyId: undefined,
        buffAccountId: undefined,
        buffNickname: undefined,
        bindMobile: undefined,
        buffSession: undefined
      }
      if (this.sessionResolveTimer) {
        clearTimeout(this.sessionResolveTimer)
        this.sessionResolveTimer = undefined
      }
      this.qrLogin = {
        loading: false,
        pollLoading: false,
        loginTicket: undefined,
        qrCode: undefined,
        qrContent: undefined,
        status: "IDLE",
        message: ""
      }
    },
    handleAdd() {
      this.resetAddState()
      this.openAdd = true
      this.loadProxyOptions().then(() => {
        if (!this.proxyOptions.length) {
          this.$modal.msgWarning("请先在代理管理中添加可用代理")
        }
      })
      this.$nextTick(() => {
        this.resetForm("proxyStepForm")
        this.resetForm("addForm")
      })
    },
    cancelAdd() {
      this.stopQrPolling()
      this.openAdd = false
      this.resetAddState()
    },
    nextAddStep() {
      this.$refs["proxyStepForm"].validate(valid => {
        if (!valid) {
          return
        }
        this.addForm.proxyId = this.proxyStepForm.proxyId
        this.addStep = 2
        this.startQrLoginFlow()
      })
    },
    prevAddStep() {
      this.stopQrPolling()
      this.addStep = 1
    },
    stopQrPolling() {
      if (this.qrPollTimer) {
        clearTimeout(this.qrPollTimer)
        this.qrPollTimer = undefined
      }
    },
    async startQrLoginFlow() {
      if (!this.addForm.proxyId) {
        return
      }
      this.stopQrPolling()
      this.qrLogin.loading = true
      this.qrLogin.pollLoading = false
      this.qrLogin.status = "STARTING"
      this.qrLogin.message = "正在通过代理生成二维码..."
      this.qrLogin.loginTicket = undefined
      this.qrLogin.qrCode = undefined
      this.qrLogin.qrContent = undefined
      this.addForm.buffSession = undefined
      this.addForm.buffAccountId = undefined
      this.addForm.buffNickname = undefined
      this.addForm.bindMobile = undefined
      try {
        const response = await startBuffQrLogin({ proxyId: this.addForm.proxyId })
        const data = response.data || {}
        this.qrLogin.loginTicket = data.loginTicket
        this.qrLogin.qrCode = data.qrCode
        this.qrLogin.qrContent = data.qrContent
        this.qrLogin.status = data.status || "PENDING"
        this.qrLogin.message = "请使用 BUFF App 扫码并在手机确认登录"
        if (!this.qrLogin.loginTicket) {
          this.$modal.msgError("二维码初始化失败：缺少登录票据")
          return
        }
        this.scheduleQrPoll()
      } catch (e) {
        this.qrLogin.status = "FAILED"
        this.qrLogin.message = "二维码初始化失败，请重试"
      } finally {
        this.qrLogin.loading = false
      }
    },
    scheduleQrPoll(delay = 1600) {
      this.stopQrPolling()
      this.qrPollTimer = setTimeout(() => {
        this.pollQrLoginOnce()
      }, delay)
    },
    async pollQrLoginOnce() {
      if (!this.openAdd || this.addStep !== 2 || !this.qrLogin.loginTicket) {
        return
      }
      this.qrLogin.pollLoading = true
      try {
        const response = await pollBuffQrLogin({ loginTicket: this.qrLogin.loginTicket })
        const data = response.data || {}
        const status = data.status || "PENDING"
        this.qrLogin.status = status
        this.qrLogin.message = data.message || this.getQrStatusText(status)
        if (status === "SUCCESS") {
          this.fillFormByQrResult(data)
          this.stopQrPolling()
          return
        }
        if (status === "EXPIRED") {
          this.stopQrPolling()
          this.$modal.msgWarning("二维码已过期，请点击“重新获取二维码”")
          return
        }
        if (status === "FAILED") {
          this.stopQrPolling()
          return
        }
        this.scheduleQrPoll(data.pollIntervalMs || 1600)
      } catch (e) {
        this.qrLogin.status = "FAILED"
        this.qrLogin.message = "轮询失败，请重新获取二维码"
        this.stopQrPolling()
      } finally {
        this.qrLogin.pollLoading = false
      }
    },
    fillFormByQrResult(data) {
      if (data.buffSession) {
        this.addForm.buffSession = data.buffSession
      }
      if (data.buffAccountId) {
        this.addForm.buffAccountId = data.buffAccountId
      }
      if (data.buffNickname) {
        this.addForm.buffNickname = data.buffNickname
      }
      if (data.bindMobile) {
        this.addForm.bindMobile = data.bindMobile
      }
      this.$modal.msgSuccess("扫码成功，账号信息已自动回填")
    },
    getQrStatusText(status) {
      if (status === "SCANNED") {
        return "已扫码，等待手机确认"
      }
      if (status === "CONFIRMED") {
        return "手机已确认，正在完成登录"
      }
      if (status === "EXPIRED") {
        return "二维码已过期"
      }
      if (status === "FAILED") {
        return "登录失败，请重试"
      }
      return "等待扫码中..."
    },
    handleSessionInput() {
      if (this.sessionResolveTimer) {
        clearTimeout(this.sessionResolveTimer)
      }
      if (!this.addForm.buffSession || !this.addForm.buffSession.trim()) {
        return
      }
      this.sessionResolveTimer = setTimeout(() => {
        this.resolveProfile(true)
      }, 800)
    },
    async resolveProfile(silent) {
      const session = this.addForm.buffSession ? this.addForm.buffSession.trim() : ""
      if (!this.addForm.proxyId) {
        if (!silent) {
          this.$modal.msgWarning("请先选择代理")
        }
        return false
      }
      if (!session) {
        if (!silent) {
          this.$modal.msgWarning("请先输入session")
        }
        return false
      }
      this.resolveLoading = true
      try {
        const response = await resolveBuffAccountProfile({
          proxyId: this.addForm.proxyId,
          buffSession: session
        })
        const data = response.data || {}
        if (data.buffAccountId) {
          this.addForm.buffAccountId = data.buffAccountId
        }
        if (data.buffNickname) {
          this.addForm.buffNickname = data.buffNickname
        }
        if (data.bindMobile) {
          this.addForm.bindMobile = data.bindMobile
        }
        if (!this.addForm.buffAccountId) {
          if (!silent) {
            this.$modal.msgWarning("未解析到BUFF账号ID，请重新扫码或检查session")
          }
          return false
        }
        if (!silent) {
          this.$modal.msgSuccess("账号信息已自动补全")
        }
        return true
      } catch (e) {
        return false
      } finally {
        this.resolveLoading = false
      }
    },
    submitAdd() {
      this.$refs["addForm"].validate(async valid => {
        if (!valid) {
          return
        }
        this.submitLoading = true
        try {
          if (!this.addForm.buffAccountId) {
            const resolved = await this.resolveProfile(false)
            if (!resolved) {
              return
            }
          }
          await addBuffAccount(this.addForm)
          this.$modal.msgSuccess("新增成功")
          this.openAdd = false
          this.resetAddState()
          this.getList()
        } finally {
          this.submitLoading = false
        }
      })
    },
    handleDelete(row) {
      const accountIds = row && row.accountId ? row.accountId : this.ids
      this.$modal.confirm('是否确认删除BUFF账号编号为"' + accountIds + '"的数据项？').then(() => {
        return delBuffAccount(accountIds)
      }).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    },
    requireProxyBinding(row) {
      if (!row.proxyId) {
        this.$modal.msgWarning("该账号未绑定代理，请先设置代理")
        return false
      }
      return true
    },
    handleRefresh(row) {
      if (!this.requireProxyBinding(row)) {
        return
      }
      this.refreshLoadingId = row.accountId
      refreshBuffAccount(row.accountId).then(response => {
        this.$modal.msgSuccess("刷新完成，余额：" + this.formatBalance(response.account.accountBalance) + "，绑定Steam：" + response.steamCount + "个")
        this.getList()
      }).finally(() => {
        this.refreshLoadingId = undefined
      })
    },
    handleViewSteam(row) {
      if (!this.requireProxyBinding(row)) {
        return
      }
      this.steamLoading = true
      this.openSteam = true
      listBuffAccountSteam(row.accountId).then(response => {
        this.steamList = response.data || []
      }).finally(() => {
        this.steamLoading = false
      })
    },
    handleBindProxy(row) {
      this.proxyForm = {
        accountId: row.accountId,
        buffAccountId: row.buffAccountId,
        proxyId: row.proxyId
      }
      this.openProxy = true
      this.loadProxyOptions()
      this.$nextTick(() => {
        if (this.$refs["proxyForm"]) {
          this.$refs["proxyForm"].clearValidate()
        }
      })
    },
    loadProxyOptions() {
      return listProxy({ pageNum: 1, pageSize: 9999 }).then(response => {
        const rows = response.rows || []
        this.proxyOptions = rows.map(item => {
          return {
            proxyId: item.proxyId,
            display: item.proxyIp + ":" + item.proxyPort
          }
        })
      })
    },
    submitBindProxy() {
      this.$refs["proxyForm"].validate(valid => {
        if (!valid) {
          return
        }
        bindBuffAccountProxy({
          accountId: this.proxyForm.accountId,
          proxyId: this.proxyForm.proxyId
        }).then(() => {
          this.$modal.msgSuccess("设置代理成功")
          this.openProxy = false
          this.getList()
        })
      })
    }
  }
}
</script>

<style scoped lang="scss">
.add-form ::v-deep .el-form-item__label {
  white-space: nowrap;
}

.scan-wrap {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.scan-actions {
  flex: 1;
}

.form-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
}

.qr-placeholder {
  width: 140px;
  height: 140px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  background: #fafafa;
}

.mt8 {
  margin-top: 8px;
}
</style>
