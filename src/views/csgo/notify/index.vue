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
          v-hasPermi="['csgo:notify:add']"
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
          v-hasPermi="['csgo:notify:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="notifyList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="通知名称" align="center" prop="notifyName" min-width="130" />
      <el-table-column label="类型" align="center" min-width="100">
        <template slot-scope="scope">
          <el-tag type="info">{{ scope.row.notifyType || "FEISHU" }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Webhook地址" align="left" prop="webhookUrl" min-width="420" show-overflow-tooltip />
      <el-table-column label="推送状态" align="center" width="100">
        <template slot-scope="scope">
          <el-tag :type="scope.row.pushEnabled === '0' ? 'success' : 'info'">
            {{ scope.row.pushEnabled === "0" ? "启用" : "停用" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最近测试" align="center" min-width="200">
        <template slot-scope="scope">
          <div>
            <el-tag v-if="scope.row.lastTestStatus === '0'" type="success" size="mini">成功</el-tag>
            <el-tag v-else-if="scope.row.lastTestStatus === '1'" type="danger" size="mini">失败</el-tag>
            <span v-else>-</span>
          </div>
          <div class="sub-line">{{ parseTime(scope.row.lastTestTime) || "-" }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="280">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-position"
            :loading="testLoadingId === scope.row.notifyId"
            @click="handleTest(scope.row)"
            v-hasPermi="['csgo:notify:test']"
          >消息推送测试</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['csgo:notify:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['csgo:notify:remove']"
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

    <el-dialog :title="title" :visible.sync="open" width="700px" append-to-body :close-on-click-modal="false">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="通知名称" prop="notifyName">
          <el-input v-model="form.notifyName" placeholder="请输入通知名称" maxlength="64" />
        </el-form-item>
        <el-form-item label="通知类型">
          <el-input v-model="form.notifyType" disabled />
        </el-form-item>
        <el-form-item label="Webhook地址" prop="webhookUrl">
          <el-input
            v-model="form.webhookUrl"
            type="textarea"
            :rows="3"
            placeholder="请输入飞书机器人Webhook地址"
            maxlength="1024"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="推送状态" prop="pushEnabled">
          <el-switch
            v-model="form.pushEnabled"
            active-value="0"
            inactive-value="1"
            active-text="启用"
            inactive-text="停用"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="2"
            placeholder="可选：备注说明"
            maxlength="500"
            show-word-limit
          />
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
import { listNotify, getNotify, addNotify, updateNotify, delNotify, testNotify } from "@/api/csgo/notify"

export default {
  name: "CsgoNotify",
  data() {
    const validateWebhook = (rule, value, callback) => {
      if (!value) {
        callback(new Error("Webhook地址不能为空"))
      } else if (!/^https?:\/\//i.test(value)) {
        callback(new Error("Webhook地址需以 http:// 或 https:// 开头"))
      } else {
        callback()
      }
    }
    return {
      loading: true,
      total: 0,
      ids: [],
      multiple: true,
      notifyList: [],
      open: false,
      title: "",
      testLoadingId: undefined,
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      form: {},
      rules: {
        notifyName: [
          { required: true, message: "通知名称不能为空", trigger: "blur" }
        ],
        webhookUrl: [
          { required: true, validator: validateWebhook, trigger: "blur" }
        ],
        pushEnabled: [
          { required: true, message: "推送状态不能为空", trigger: "change" }
        ]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listNotify(this.queryParams).then(response => {
        this.notifyList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.notifyId)
      this.multiple = !selection.length
    },
    reset() {
      this.form = {
        notifyId: undefined,
        notifyName: "飞书机器人",
        notifyType: "FEISHU",
        webhookUrl: undefined,
        pushEnabled: "0",
        remark: undefined
      }
      this.resetForm("form")
    },
    cancel() {
      this.open = false
      this.reset()
    },
    handleAdd() {
      this.reset()
      this.title = "新增通知配置"
      this.open = true
    },
    handleUpdate(row) {
      this.reset()
      getNotify(row.notifyId).then(response => {
        this.form = response.data
        this.title = "修改通知配置"
        this.open = true
      })
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (!valid) {
          return
        }
        if (this.form.notifyId) {
          updateNotify(this.form).then(() => {
            this.$modal.msgSuccess("修改成功")
            this.open = false
            this.getList()
          })
        } else {
          addNotify(this.form).then(() => {
            this.$modal.msgSuccess("新增成功")
            this.open = false
            this.getList()
          })
        }
      })
    },
    handleDelete(row) {
      const notifyIds = row && row.notifyId ? row.notifyId : this.ids
      this.$modal.confirm('是否确认删除通知配置编号为"' + notifyIds + '"的数据项？').then(() => {
        return delNotify(notifyIds)
      }).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    },
    handleTest(row) {
      this.testLoadingId = row.notifyId
      testNotify(row.notifyId).then(() => {
        this.$modal.msgSuccess("测试消息已推送")
        this.getList()
      }).finally(() => {
        this.testLoadingId = undefined
      })
    }
  }
}
</script>

<style scoped>
.sub-line {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}
</style>
