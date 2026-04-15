<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" :inline="true" label-width="80px">
      <el-form-item label="规则名称" prop="ruleName">
        <el-input v-model="queryParams.ruleName" placeholder="请输入规则名称" clearable size="small" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="上架平台" prop="platform">
        <el-select v-model="queryParams.platform" placeholder="请选择" clearable size="small" style="width: 140px">
          <el-option label="BUFF" value="BUFF" />
          <el-option label="UU" value="UU" />
          <el-option label="双平台" value="BOTH" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择" clearable size="small" style="width: 120px">
          <el-option label="运行中" value="0" />
          <el-option label="已停止" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleQuery">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd">新增规则</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="el-icon-delete" size="mini" :disabled="multiple" @click="handleDelete()">删除</el-button>
      </el-col>
      <right-toolbar @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="ruleList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="规则名称" prop="ruleName" min-width="180" />
      <el-table-column label="下单账号" prop="orderAccount" min-width="180" />
      <el-table-column label="上架平台" prop="platformLabel" min-width="120" align="center" />
      <el-table-column label="最低利润率" prop="minProfitRate" min-width="110" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.minProfitRate }}%</span>
        </template>
      </el-table-column>
      <el-table-column label="轮询间隔" prop="pollInterval" min-width="100" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.pollInterval }}s</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" prop="status" min-width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">{{ scope.row.status === "0" ? "运行中" : "已停止" }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" prop="updateTime" min-width="160" align="center">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.updateTime) || "-" }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" min-width="240">
        <template slot-scope="scope">
          <el-button type="text" size="mini" icon="el-icon-edit" @click="handleEdit(scope.row)">编辑</el-button>
          <el-button v-if="scope.row.status !== '0'" type="text" size="mini" icon="el-icon-video-play" @click="handleStart(scope.row)">启动</el-button>
          <el-button v-else type="text" size="mini" icon="el-icon-video-pause" @click="handleStop(scope.row)">停止</el-button>
          <el-button type="text" size="mini" icon="el-icon-delete" @click="handleDelete(scope.row)">删除</el-button>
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

    <el-dialog :title="title" :visible.sync="open" width="640px" append-to-body :close-on-click-modal="false">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="规则名称" prop="ruleName">
          <el-input v-model="form.ruleName" placeholder="请输入规则名称" maxlength="64" />
        </el-form-item>
        <el-form-item label="下单账号" prop="orderAccountId">
          <el-select v-model="form.orderAccountId" placeholder="请选择下单账号" style="width: 100%">
            <el-option v-for="item in orderAccountOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="上架平台" prop="platform">
          <el-select v-model="form.platform" placeholder="请选择上架平台" style="width: 100%">
            <el-option label="BUFF" value="BUFF" />
            <el-option label="UU" value="UU" />
            <el-option label="双平台" value="BOTH" />
          </el-select>
        </el-form-item>
        <el-form-item label="最低利润率" prop="minProfitRate">
          <el-input-number v-model="form.minProfitRate" :min="0" :max="100" :precision="2" :step="0.5" style="width: 100%" />
        </el-form-item>
        <el-form-item label="轮询间隔(秒)" prop="pollInterval">
          <el-input-number v-model="form.pollInterval" :min="30" :max="3600" :step="10" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="200" placeholder="可选" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确定</el-button>
        <el-button @click="cancel">取消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listAutoListingRule,
  addAutoListingRule,
  updateAutoListingRule,
  delAutoListingRule,
  startAutoListingRule,
  stopAutoListingRule
} from "@/api/csgo/listing"

export default {
  name: "ListingAuto",
  data() {
    return {
      loading: false,
      total: 0,
      ruleList: [],
      ids: [],
      multiple: true,
      open: false,
      title: "",
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        ruleName: undefined,
        platform: undefined,
        status: undefined
      },
      form: {},
      orderAccountOptions: [],
      rules: {
        ruleName: [{ required: true, message: "规则名称不能为空", trigger: "blur" }],
        orderAccountId: [{ required: true, message: "下单账号不能为空", trigger: "change" }],
        platform: [{ required: true, message: "上架平台不能为空", trigger: "change" }],
        minProfitRate: [{ required: true, message: "最低利润率不能为空", trigger: "blur" }],
        pollInterval: [{ required: true, message: "轮询间隔不能为空", trigger: "blur" }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listAutoListingRule(this.queryParams).then(response => {
        this.ruleList = response.rows || []
        this.total = response.total || 0
      }).catch(() => {
        this.ruleList = []
        this.total = 0
      }).finally(() => {
        this.loading = false
      })
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.ruleId)
      this.multiple = !selection.length
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm("queryForm")
      this.handleQuery()
    },
    reset() {
      this.form = {
        ruleId: undefined,
        ruleName: undefined,
        orderAccountId: undefined,
        platform: "BUFF",
        minProfitRate: 5,
        pollInterval: 300,
        remark: undefined
      }
      this.orderAccountOptions = []
      this.resetForm("form")
    },
    handleAdd() {
      this.reset()
      this.title = "新增自动上架规则"
      this.open = true
    },
    handleEdit(row) {
      this.reset()
      this.form = Object.assign({}, this.form, row || {})
      this.title = "修改自动上架规则"
      this.open = true
    },
    cancel() {
      this.open = false
      this.reset()
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (!valid) {
          return
        }
        const requestFn = this.form.ruleId ? updateAutoListingRule : addAutoListingRule
        requestFn(this.form).then(() => {
          this.$modal.msgSuccess(this.form.ruleId ? "修改成功" : "新增成功")
          this.open = false
          this.getList()
        }).catch(() => {
          this.$modal.msgWarning("后端接口暂未完成，已预留")
        })
      })
    },
    handleStart(row) {
      startAutoListingRule(row.ruleId).then(() => {
        this.$modal.msgSuccess("规则启动请求已发送")
        this.getList()
      }).catch(() => {
        this.$modal.msgWarning("后端接口暂未完成，已预留")
      })
    },
    handleStop(row) {
      stopAutoListingRule(row.ruleId).then(() => {
        this.$modal.msgSuccess("规则停止请求已发送")
        this.getList()
      }).catch(() => {
        this.$modal.msgWarning("后端接口暂未完成，已预留")
      })
    },
    handleDelete(row) {
      const ruleIds = row && row.ruleId ? [row.ruleId] : this.ids
      if (!ruleIds || !ruleIds.length) {
        this.$modal.msgWarning("请先选择要删除的规则")
        return
      }
      this.$modal.confirm('是否确认删除自动上架规则编号为 "' + ruleIds.join(",") + '" 的数据项？').then(() => {
        const reqList = ruleIds.map(id => delAutoListingRule(id))
        return Promise.all(reqList)
      }).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    }
  }
}
</script>
