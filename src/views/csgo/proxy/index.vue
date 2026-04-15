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
          v-hasPermi="['csgo:proxy:add']"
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
          v-hasPermi="['csgo:proxy:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="proxyList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="IP" align="center" prop="proxyIp" min-width="180" />
      <el-table-column label="端口" align="center" prop="proxyPort" width="120" />
      <el-table-column label="状态" align="center" prop="status" width="120">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'danger'">
            {{ scope.row.status === "0" ? "有效" : "失效" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" align="center" prop="updateTime" width="180">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="260">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-refresh"
            :loading="testLoadingId === scope.row.proxyId"
            @click="handleTest(scope.row)"
            v-hasPermi="['csgo:proxy:test']"
          >测试</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['csgo:proxy:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:proxy:remove']"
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

    <el-dialog :title="title" :visible.sync="open" width="520px" append-to-body :close-on-click-modal="false">
      <el-form ref="form" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="代理IP" prop="proxyIp">
          <el-input v-model="form.proxyIp" placeholder="请输入代理IP" maxlength="64" />
        </el-form-item>
        <el-form-item label="代理端口" prop="proxyPort">
          <el-input-number v-model="form.proxyPort" :min="1" :max="65535" controls-position="right" />
        </el-form-item>
        <el-form-item label="用户名" prop="proxyUsername">
          <el-input v-model="form.proxyUsername" placeholder="请输入用户名" maxlength="128" />
        </el-form-item>
        <el-form-item label="密码" prop="proxyPassword">
          <el-input v-model="form.proxyPassword" placeholder="请输入密码" maxlength="128" show-password />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listProxy, getProxy, addProxy, updateProxy, delProxy, testProxy } from "@/api/csgo/proxy"

export default {
  name: "CsgoProxy",
  data() {
    const validateIpv4 = (rule, value, callback) => {
      const ipv4Reg = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)$/
      if (!value) {
        callback(new Error("代理IP不能为空"))
      } else if (!ipv4Reg.test(value)) {
        callback(new Error("请输入正确的IPv4地址"))
      } else {
        callback()
      }
    }
    return {
      loading: true,
      ids: [],
      multiple: true,
      total: 0,
      proxyList: [],
      title: "",
      open: false,
      testLoadingId: undefined,
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      form: {},
      rules: {
        proxyIp: [
          { required: true, validator: validateIpv4, trigger: "blur" }
        ],
        proxyPort: [
          { required: true, message: "代理端口不能为空", trigger: "blur" }
        ]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    /** 查询HTTP代理列表 */
    getList() {
      this.loading = true
      listProxy(this.queryParams).then(response => {
        this.proxyList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    // 取消按钮
    cancel() {
      this.open = false
      this.reset()
    },
    // 表单重置
    reset() {
      this.form = {
        proxyId: undefined,
        proxyIp: undefined,
        proxyPort: undefined,
        proxyUsername: undefined,
        proxyPassword: undefined
      }
      this.resetForm("form")
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.proxyId)
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset()
      this.open = true
      this.title = "新增HTTP代理"
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset()
      const proxyId = row.proxyId
      getProxy(proxyId).then(response => {
        this.form = response.data
        this.open = true
        this.title = "修改HTTP代理"
      })
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.proxyId !== undefined) {
            updateProxy(this.form).then(() => {
              this.$modal.msgSuccess("修改成功")
              this.open = false
              this.getList()
            })
          } else {
            addProxy(this.form).then(() => {
              this.$modal.msgSuccess("新增成功")
              this.open = false
              this.getList()
            })
          }
        }
      })
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const proxyIds = row && row.proxyId ? row.proxyId : this.ids
      this.$modal.confirm('是否确认删除HTTP代理编号为"' + proxyIds + '"的数据项？').then(() => {
        return delProxy(proxyIds)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess("删除成功")
      }).catch(() => {})
    },
    /** 测试按钮操作 */
    handleTest(row) {
      this.testLoadingId = row.proxyId
      testProxy(row.proxyId).then(response => {
        this.$modal.msgSuccess("测试完成，当前状态：" + response.statusLabel)
        this.getList()
      }).finally(() => {
        this.testLoadingId = undefined
      })
    }
  }
}
</script>
