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
          v-hasPermi="['csgo:steamAccount:add']"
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
          v-hasPermi="['csgo:steamAccount:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="accountList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="Steam账号" align="center" prop="steamUsername" min-width="160" />
      <el-table-column label="SteamID" align="center" prop="steamId" min-width="220" />
      <el-table-column label="Steam昵称" align="center" prop="steamNickname" min-width="160" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'danger'">
            {{ scope.row.status === '0' ? '有效' : '失效' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" align="center" prop="updateTime" width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="280">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-refresh-left"
            :loading="refreshLoadingId === scope.row.accountId"
            @click="handleRefresh(scope.row)"
            v-hasPermi="['csgo:steamAccount:test']"
          >更新</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-refresh"
            :loading="testLoadingId === scope.row.accountId"
            @click="handleTest(scope.row)"
            v-hasPermi="['csgo:steamAccount:test']"
          >测试</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:steamAccount:remove']"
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

    <el-dialog title="新增Steam账号" :visible.sync="open" width="720px" append-to-body :close-on-click-modal="false">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="Steam账号" prop="steamUsername">
          <el-input v-model="form.steamUsername" placeholder="请输入Steam登录账号" maxlength="120" />
        </el-form-item>
        <el-form-item label="Steam密码" prop="steamPassword">
          <el-input v-model="form.steamPassword" placeholder="请输入Steam登录密码" maxlength="120" show-password />
        </el-form-item>
        <el-form-item label="代理模式">
          <el-input value="Steamauto 内置代理模式（accelerator）" disabled />
        </el-form-item>
        <el-form-item label="MAFile文件" required>
          <el-upload
            ref="mafileUpload"
            action="#"
            :auto-upload="false"
            :show-file-list="true"
            :file-list="maFileList"
            :limit="1"
            :on-change="handleMafileChange"
            :on-remove="handleMafileRemove"
            :on-exceed="handleMafileExceed"
          >
            <el-button size="mini" type="primary" plain icon="el-icon-upload2">选择MAFile</el-button>
          </el-upload>
          <div class="form-tip">上传后会自动解析 shared_secret / identity_secret，并在新增成功时同步保存一份 Steam session cookies。</div>
        </el-form-item>
        <el-form-item label="解析结果">
          <div class="mafile-result">
            <div>账号：{{ mafileParsed.accountName || '-' }}</div>
            <div>SteamID：{{ mafileParsed.steamId || '-' }}</div>
            <div>动态令牌：{{ mafileParsed.oneTimeCode || '-' }}</div>
            <div>设备指纹：{{ mafileParsed.deviceId || '-' }}</div>
          </div>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="submitLoading" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listSteamAccount,
  parseSteamMafile,
  addSteamAccount,
  delSteamAccount,
  testSteamAccount,
  refreshSteamAccount
} from '@/api/csgo/steamAccount'

export default {
  name: 'SteamAccount',
  data() {
    return {
      loading: true,
      total: 0,
      accountList: [],
      ids: [],
      multiple: true,
      testLoadingId: undefined,
      refreshLoadingId: undefined,
      submitLoading: false,
      open: false,
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      form: {},
      rules: {
        steamUsername: [
          { required: true, message: 'Steam账号不能为空', trigger: 'blur' }
        ],
        steamPassword: [
          { required: true, message: 'Steam密码不能为空', trigger: 'blur' }
        ]
      },
      maFileList: [],
      maFileRaw: undefined,
      mafileParsed: {}
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listSteamAccount(this.queryParams).then(response => {
        this.accountList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.accountId)
      this.multiple = !selection.length
    },
    handleAdd() {
      this.reset()
      this.open = true
    },
    reset() {
      this.form = {
        steamUsername: undefined,
        steamPassword: undefined
      }
      this.maFileList = []
      this.maFileRaw = undefined
      this.mafileParsed = {}
      this.resetForm('form')
    },
    cancel() {
      this.open = false
      this.reset()
    },
    handleMafileExceed() {
      this.$modal.msgWarning('仅支持上传一个MAFile')
    },
    handleMafileRemove() {
      this.maFileRaw = undefined
      this.mafileParsed = {}
    },
    handleMafileChange(file, fileList) {
      const latest = fileList[fileList.length - 1]
      this.maFileList = latest ? [latest] : []
      this.maFileRaw = latest && latest.raw ? latest.raw : undefined
      if (!this.maFileRaw) {
        this.mafileParsed = {}
        return
      }
      const formData = new FormData()
      formData.append('maFile', this.maFileRaw)
      parseSteamMafile(formData).then(response => {
        this.mafileParsed = response.data || {}
        if (!this.form.steamUsername && this.mafileParsed.accountName) {
          this.form.steamUsername = this.mafileParsed.accountName
        }
      }).catch(() => {
        this.mafileParsed = {}
      })
    },
    submitForm() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          return
        }
        if (!this.maFileRaw) {
          this.$modal.msgWarning('请先上传MAFile文件')
          return
        }

        const formData = new FormData()
        formData.append('steamUsername', this.form.steamUsername)
        formData.append('steamPassword', this.form.steamPassword)
        formData.append('maFile', this.maFileRaw)

        this.submitLoading = true
        addSteamAccount(formData).then(() => {
          this.$modal.msgSuccess('新增成功，已保存Steam session cookies')
          this.open = false
          this.getList()
        }).finally(() => {
          this.submitLoading = false
        })
      })
    },
    handleDelete(row) {
      const accountIds = row && row.accountId ? row.accountId : this.ids
      this.$modal.confirm('是否确认删除Steam账号编号为"' + accountIds + '"的数据项？').then(() => {
        return delSteamAccount(accountIds)
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    handleTest(row) {
      this.testLoadingId = row.accountId
      testSteamAccount(row.accountId).then(response => {
        this.$modal.msgSuccess('测试完成，当前状态：' + response.statusLabel)
        this.getList()
      }).finally(() => {
        this.testLoadingId = undefined
      })
    },
    handleRefresh(row) {
      this.refreshLoadingId = row.accountId
      refreshSteamAccount(row.accountId).then(() => {
        this.$modal.msgSuccess('更新成功，已刷新并保存Steam session cookies')
        this.getList()
      }).finally(() => {
        this.refreshLoadingId = undefined
      })
    }
  }
}
</script>

<style scoped>
.form-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
}

.mafile-result {
  padding: 8px 12px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fafafa;
  line-height: 1.9;
  color: #606266;
}
</style>
