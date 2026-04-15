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
      <el-table-column label="BUFF账号ID" align="center" prop="buffAccountId" min-width="130" show-overflow-tooltip />
      <el-table-column label="BUFF昵称" align="center" prop="buffNickname" min-width="120" show-overflow-tooltip />
      <el-table-column label="绑定手机" align="center" prop="bindMobile" min-width="120" show-overflow-tooltip />
      <el-table-column label="状态" align="center" prop="status" width="78">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'danger'">
            {{ scope.row.status === "0" ? "有效" : "失效" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="运行状态" align="center" min-width="128">
        <template slot-scope="scope">
          <el-tag :type="runtimeStatusType(scope.row)">
            {{ scope.row.runtimeStatusText || "空闲" }}
            <span v-if="scope.row.runtimeState === 'COOLDOWN'"> {{ scope.row.cooldownSeconds || 0 }}s</span>
          </el-tag>
          <div v-if="scope.row.verifyUrl" class="mt8">
            <el-link type="danger" :underline="false" @click="handleOpenVerify(scope.row)">去验证</el-link>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="下单" align="center" width="70">
        <template slot-scope="scope">
          <el-switch
            :value="hasOrderUsage(scope.row)"
            :disabled="usageLoadingId === scope.row.accountId"
            @change="val => handleToggleUsage(scope.row, 'ORDER', val)"
          />
        </template>
      </el-table-column>
      <el-table-column label="扫货" align="center" width="70">
        <template slot-scope="scope">
          <el-switch
            :value="hasScanUsage(scope.row)"
            :disabled="usageLoadingId === scope.row.accountId"
            @change="val => handleToggleUsage(scope.row, 'SCAN', val)"
          />
        </template>
      </el-table-column>
      <el-table-column label="账户余额" align="center" prop="accountBalance" width="95">
        <template slot-scope="scope">
          <span>{{ formatBalance(scope.row.accountBalance) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="代理" align="center" prop="proxyDisplay" min-width="120" show-overflow-tooltip>
        <template slot-scope="scope">
          <span>{{ scope.row.proxyDisplay || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" min-width="220">
        <template slot-scope="scope">
          <div class="op-wrap">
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
          >Steam</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-setting"
            @click="handleBindProxy(scope.row)"
            v-hasPermi="['csgo:buffAccount:bindProxy']"
          >代理</el-button>
          <el-button
            v-if="scope.row.verifyUrl"
            size="mini"
            type="text"
            icon="el-icon-link"
            @click="handleOpenVerify(scope.row)"
          >去验证</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:buffAccount:remove']"
          >删除</el-button>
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

    <el-dialog title="添加BUFF账号" :visible.sync="openAdd" width="860px" append-to-body :close-on-click-modal="false" @close="cancelAdd">
      <el-steps :active="addStep - 1" finish-status="success" align-center class="mb16">
        <el-step title="选择方式" />
        <el-step title="授权信息" />
      </el-steps>

      <div v-show="addStep === 1">
        <el-form ref="proxyStepForm" :model="proxyStepForm" label-width="120px" class="add-form">
          <el-form-item v-if="isScanUsage" label="添加方式">
            <el-radio-group v-model="proxyStepForm.addMode">
              <el-radio label="QR">扫码添加</el-radio>
              <el-radio label="IMPORT">从下单账号导入</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="!isScanUsage || proxyStepForm.addMode === 'QR'" label="选择代理">
            <el-select v-model="proxyStepForm.proxyId" placeholder="请选择已添加的代理" style="width: 100%">
              <el-option v-for="item in proxyOptions" :key="item.proxyId" :label="item.display" :value="item.proxyId" />
            </el-select>
          </el-form-item>
          <div v-if="(!isScanUsage || proxyStepForm.addMode === 'QR') && !proxyOptions.length" class="form-tip">
            暂无可选代理，请先到“代理管理”添加代理。
          </div>
        </el-form>
      </div>

      <div v-show="addStep === 2">
        <el-form
          v-if="isScanUsage && proxyStepForm.addMode === 'IMPORT'"
          ref="importForm"
          :model="importForm"
          :rules="importRules"
          label-width="120px"
          class="add-form"
        >
          <el-form-item label="导入来源" prop="sourceAccountId">
            <el-select v-model="importForm.sourceAccountId" placeholder="请选择下单账号" style="width: 100%">
              <el-option
                v-for="item in orderAccountOptions"
                :key="item.accountId"
                :label="formatOrderOption(item)"
                :value="item.accountId"
              />
            </el-select>
          </el-form-item>
          <div class="form-tip">导入会复制下单账号的 BUFF 会话、代理、余额状态及 Steam 绑定到扫货账号。</div>
        </el-form>

        <el-form v-else ref="addForm" :model="addForm" :rules="addRules" label-width="120px" class="add-form">
          <el-form-item label="已选代理">
            <el-input :value="selectedProxyDisplay" disabled />
          </el-form-item>
          <el-form-item label="APP扫码授权">
            <div class="scan-wrap">
              <div class="qr-placeholder">
                <img v-if="qrLogin.qrCode" :src="qrLogin.qrCode" class="qr-img" alt="BUFF二维码" />
                <span v-else>{{ qrLogin.loading ? "二维码加载中..." : "二维码将自动生成" }}</span>
              </div>
              <div class="scan-actions">
                <div class="scan-status">
                  <i class="el-icon-loading" v-if="qrLogin.loading || qrLogin.pollLoading"></i>
                  <span>{{ qrLogin.message || getQrStatusText(qrLogin.status) }}</span>
                </div>
                <el-button size="mini" type="primary" plain :loading="qrLogin.loading" @click="startQrLoginFlow">
                  重新获取二维码
                </el-button>
                <div class="form-tip">扫码登录会通过当前代理执行全流程，手机确认后自动回填账号信息与 session。</div>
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
        <el-button @click="cancelAdd">取消</el-button>
        <el-button v-if="addStep === 2" @click="prevAddStep">上一步</el-button>
        <el-button v-if="addStep === 1" type="primary" @click="nextAddStep">下一步</el-button>
        <el-button v-if="addStep === 2" type="primary" :loading="submitLoading" @click="submitAdd">确定</el-button>
      </div>
    </el-dialog>

    <el-dialog title="查看绑定Steam" :visible.sync="openSteam" width="700px" append-to-body :close-on-click-modal="false">
      <el-table :data="steamList" v-loading="steamLoading">
        <el-table-column label="Steam ID" align="center" prop="steamId" min-width="220" />
        <el-table-column label="Steam昵称" align="center" prop="steamNickname" min-width="160" />
        <el-table-column label="是否可交易" align="center" prop="tradeable" min-width="120" />
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openSteam = false">关闭</el-button>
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
        <el-button type="primary" @click="submitBindProxy">确定</el-button>
        <el-button @click="openProxy = false">取消</el-button>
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
  updateBuffAccountUsage,
  resolveBuffAccountProfile,
  startBuffQrLogin,
  pollBuffQrLogin,
  listOrderBuffAccountOptions,
  importBuffAccountFromOrder
} from "@/api/csgo/buffAccount"
import { listProxy } from "@/api/csgo/proxy"

const USAGE_ORDER = "ORDER"
const USAGE_SCAN = "SCAN"
const USAGE_BOTH = "BOTH"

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
      usageLoadingId: undefined,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        accountUsage: undefined
      },
      openAdd: false,
      addStep: 1,
      proxyStepForm: {},
      addForm: {},
      importForm: {},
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
      importRules: {
        sourceAccountId: [
          { required: true, message: "请选择下单账号", trigger: "change" }
        ]
      },
      openSteam: false,
      steamLoading: false,
      steamList: [],
      openProxy: false,
      proxyForm: {},
      proxyOptions: [],
      orderAccountOptions: [],
      proxyRules: {
        proxyId: [
          { required: true, message: "请选择代理", trigger: "change" }
        ]
      }
    }
  },
  computed: {
    isScanUsage() {
      return this.queryParams.accountUsage === USAGE_SCAN
    },
    selectedProxyDisplay() {
      const target = this.proxyOptions.find(item => item.proxyId === this.addForm.proxyId)
      return target ? target.display : "-"
    }
  },
  watch: {
    "$route.query.accountUsage"() {
      const usage = this.getRouteUsage()
      if (this.queryParams.accountUsage !== usage) {
        this.queryParams.accountUsage = usage
        this.getList()
      }
    }
  },
  created() {
    this.queryParams.accountUsage = this.getRouteUsage()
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
    getRouteUsage() {
      const raw = (this.$route.query && this.$route.query.accountUsage) ? String(this.$route.query.accountUsage).toUpperCase() : ""
      if (raw === USAGE_ORDER || raw === USAGE_SCAN || raw === USAGE_BOTH) {
        return raw
      }
      return undefined
    },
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
    hasOrderUsage(row) {
      const usage = row && row.accountUsage ? String(row.accountUsage).toUpperCase() : ""
      return usage === USAGE_ORDER || usage === USAGE_BOTH
    },
    hasScanUsage(row) {
      const usage = row && row.accountUsage ? String(row.accountUsage).toUpperCase() : ""
      return usage === USAGE_SCAN || usage === USAGE_BOTH
    },
    handleToggleUsage(row, type, enabled) {
      if (!row || !row.accountId) {
        return
      }
      const nextOrder = type === USAGE_ORDER ? !!enabled : this.hasOrderUsage(row)
      const nextScan = type === USAGE_SCAN ? !!enabled : this.hasScanUsage(row)
      if (!nextOrder && !nextScan) {
        this.$modal.msgWarning("下单和扫货不能同时关闭")
        this.getList()
        return
      }
      this.usageLoadingId = row.accountId
      updateBuffAccountUsage(row.accountId, {
        enableOrder: nextOrder,
        enableScan: nextScan
      }).then(() => {
        this.$modal.msgSuccess("用途已更新")
        this.getList()
      }).catch(() => {
        this.getList()
      }).finally(() => {
        this.usageLoadingId = undefined
      })
    },
    runtimeStatusType(row) {
      if (!row || row.runtimeState === "IDLE") {
        return "success"
      }
      if (row.runtimeState === "VERIFY_PENDING") {
        return "danger"
      }
      if (row.runtimeState === "COOLDOWN") {
        return "warning"
      }
      return "info"
    },
    handleOpenVerify(row) {
      if (!row || !row.verifyUrl) {
        this.$modal.msgWarning("暂无验证链接")
        return
      }
      window.open(row.verifyUrl, "_blank")
    },
    formatOrderOption(item) {
      const nickname = item.buffNickname || "-"
      return `${nickname} (${item.buffAccountId})`
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.accountId)
      this.multiple = !selection.length
    },
    resetAddState() {
      this.stopQrPolling()
      this.addStep = 1
      this.proxyStepForm = {
        addMode: "QR",
        proxyId: undefined
      }
      this.addForm = {
        proxyId: undefined,
        buffAccountId: undefined,
        buffNickname: undefined,
        bindMobile: undefined,
        buffSession: undefined,
        accountUsage: this.queryParams.accountUsage || USAGE_ORDER
      }
      this.importForm = {
        sourceAccountId: undefined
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
    async handleAdd() {
      this.resetAddState()
      this.openAdd = true
      await this.loadProxyOptions()
      if (!this.proxyOptions.length) {
        this.$modal.msgWarning("请先在代理管理中添加可用代理")
      }
      if (this.isScanUsage) {
        await this.loadOrderAccountOptions()
      }
      this.$nextTick(() => {
        this.resetForm("proxyStepForm")
        this.resetForm("addForm")
        this.resetForm("importForm")
      })
    },
    cancelAdd() {
      this.stopQrPolling()
      this.openAdd = false
      this.resetAddState()
    },
    async nextAddStep() {
      const addMode = this.proxyStepForm.addMode || "QR"
      if (!this.isScanUsage || addMode === "QR") {
        if (!this.proxyStepForm.proxyId) {
          this.$modal.msgWarning("请选择代理")
          return
        }
        this.addForm.proxyId = this.proxyStepForm.proxyId
        this.addStep = 2
        this.startQrLoginFlow()
        return
      }
      this.addForm.proxyId = undefined
      this.stopQrPolling()
      this.addStep = 2
      if (!this.orderAccountOptions.length) {
        await this.loadOrderAccountOptions()
      }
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
      if (this.isScanUsage && this.proxyStepForm.addMode === "IMPORT") {
        this.$refs["importForm"].validate(async valid => {
          if (!valid) {
            return
          }
          this.submitLoading = true
          try {
            await importBuffAccountFromOrder(this.importForm.sourceAccountId)
            this.$modal.msgSuccess("导入成功")
            this.openAdd = false
            this.resetAddState()
            this.getList()
          } finally {
            this.submitLoading = false
          }
        })
        return
      }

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
          this.addForm.accountUsage = this.queryParams.accountUsage || USAGE_ORDER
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
        this.$modal.msgSuccess("刷新完成，余额：" + this.formatBalance(response.account.accountBalance))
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
    loadOrderAccountOptions() {
      return listOrderBuffAccountOptions().then(response => {
        this.orderAccountOptions = response.data || []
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

.scan-status {
  min-height: 22px;
  margin-bottom: 8px;
  color: #606266;
  font-size: 13px;
}

.scan-status .el-icon-loading {
  margin-right: 6px;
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

.qr-img {
  width: 132px;
  height: 132px;
}

.mt8 {
  margin-top: 8px;
}

.op-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
