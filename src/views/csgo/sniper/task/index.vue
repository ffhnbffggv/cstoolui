<template>
  <div class="app-container">
    <el-form :model="queryParams" inline>
      <el-form-item>
        <el-input v-model.trim="queryParams.taskName" placeholder="任务名称" clearable style="width: 220px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleQuery">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
        <el-button type="success" size="mini" icon="el-icon-plus" v-hasPermi="['csgo:sniperTask:add']" @click="openDialog()">新建</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column label="ID" prop="taskId" width="90" align="center" />
      <el-table-column label="任务名称" prop="taskName" min-width="180" show-overflow-tooltip />
      <el-table-column label="监控频率" width="110" align="center">
        <template slot-scope="scope">{{ scope.row.monitorIntervalSec }}s</template>
      </el-table-column>
      <el-table-column label="间歇时长" width="110" align="center">
        <template slot-scope="scope">{{ scope.row.restIntervalSec }}s</template>
      </el-table-column>
      <el-table-column label="物品数" prop="itemCount" width="90" align="center" />
      <el-table-column label="关联扫货脚本" prop="scriptCount" width="120" align="center" />
      <el-table-column label="状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="String(scope.row.status) === '0' ? 'success' : 'info'">{{ String(scope.row.status) === '0' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button type="text" size="mini" @click="openDialog(scope.row)">修改</el-button>
          <el-button type="text" size="mini" @click="handleRemove(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="form.taskId ? '修改任务' : '新建任务'" :visible.sync="dialog.open" width="1120px" append-to-body :close-on-click-modal="false">
      <el-form ref="taskForm" :model="form" :rules="rules" label-width="90px">
        <el-row :gutter="12">
          <el-col :span="8"><el-form-item label="任务名称" prop="taskName"><el-input v-model.trim="form.taskName" maxlength="64" /></el-form-item></el-col>
          <el-col :span="5"><el-form-item label="监控频率" prop="monitorIntervalSec"><el-input-number v-model="form.monitorIntervalSec" :min="1" :max="86400" controls-position="right" /></el-form-item></el-col>
          <el-col :span="5"><el-form-item label="间歇时长" prop="restIntervalSec"><el-input-number v-model="form.restIntervalSec" :min="0" :max="86400" controls-position="right" /></el-form-item></el-col>
          <el-col :span="4"><el-form-item label="状态"><el-switch v-model="form.status" active-value="0" inactive-value="1" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="备注"><el-input v-model="form.remark" maxlength="500" show-word-limit /></el-form-item>

        <el-divider content-position="left">选择饰品（可为空）</el-divider>
        <el-table ref="goodsTable" :data="goodsOptions" border max-height="260" @selection-change="handleGoodsSelectionChange">
          <el-table-column type="selection" width="46" />
          <el-table-column label="物品" min-width="260">
            <template slot-scope="scope">
              <div class="item-cell">
                <img v-if="scope.row.iconUrl" class="item-thumb" :src="scope.row.iconUrl" alt="" />
                <span>{{ scope.row.goodsName || scope.row.goodsId }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="goods_id" prop="goodsId" width="120" />
          <el-table-column label="默认底价" width="120" align="center">
            <template slot-scope="scope">{{ formatMoney(scope.row.normalFloorPrice) }}</template>
          </el-table-column>
        </el-table>

        <el-divider content-position="left">任务物品配置</el-divider>
        <el-table :data="form.itemList" border max-height="280">
          <el-table-column label="物品" min-width="260">
            <template slot-scope="scope">
              <div class="item-cell">
                <img v-if="scope.row.iconUrl" class="item-thumb" :src="scope.row.iconUrl" alt="" />
                <span>{{ scope.row.goodsName || scope.row.goodsId }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="购买价格" width="160" align="center">
            <template slot-scope="scope"><el-input-number v-model="scope.row.buyPrice" :min="0" :step="0.01" :precision="2" controls-position="right" /></template>
          </el-table-column>
          <el-table-column label="购买数量" width="140" align="center">
            <template slot-scope="scope">
              <el-input-number v-model="scope.row.buyQuantity" :min="1" :max="99999" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="磨损区间" min-width="220">
            <template slot-scope="scope">
              <el-input v-model.trim="scope.row.wearInput" placeholder="多个区间用逗号分隔，如 0-0.01,0.01-0.02" />
            </template>
          </el-table-column>
        </el-table>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="dialog.submitting" @click="submitForm">确 定</el-button>
        <el-button @click="dialog.open = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  listSniperTask,
  getSniperTask,
  addSniperTask,
  updateSniperTask,
  removeSniperTask,
  listSniperTaskGoodsOptions
} from "@/api/csgo/sniperTask"

export default {
  name: "SniperTask",
  data() {
    return {
      loading: false,
      total: 0,
      list: [],
      goodsOptions: [],
      goodsSelectionSyncing: false,
      queryParams: { pageNum: 1, pageSize: 20, taskName: undefined },
      dialog: { open: false, submitting: false },
      form: this.buildForm(),
      rules: {
        taskName: [{ required: true, message: "请输入任务名称", trigger: "blur" }],
        monitorIntervalSec: [{ required: true, message: "请输入监控频率", trigger: "change" }],
        restIntervalSec: [{ required: true, message: "请输入间歇时长", trigger: "change" }]
      }
    }
  },
  created() {
    this.getList()
    this.loadGoodsOptions()
  },
  methods: {
    buildForm() {
      return { taskId: undefined, taskName: "", monitorIntervalSec: 10, restIntervalSec: 10, status: "0", remark: "", itemList: [] }
    },
    loadGoodsOptions() {
      listSniperTaskGoodsOptions().then(res => { this.goodsOptions = Array.isArray(res.data) ? res.data : [] })
    },
    getList() {
      this.loading = true
      listSniperTask(this.queryParams).then(res => {
        this.list = res.rows || []
        this.total = res.total || 0
      }).finally(() => { this.loading = false })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = { pageNum: 1, pageSize: 20, taskName: undefined }
      this.getList()
    },
    openDialog(row) {
      this.dialog.open = true
      this.dialog.submitting = false
      this.form = this.buildForm()
      this.$nextTick(() => {
        if (this.$refs.goodsTable) this.$refs.goodsTable.clearSelection()
      })
      if (!row || !row.taskId) return
      getSniperTask(row.taskId).then(res => {
        const d = res.data || {}
        this.form.taskId = d.taskId
        this.form.taskName = d.taskName
        this.form.monitorIntervalSec = d.monitorIntervalSec
        this.form.restIntervalSec = d.restIntervalSec
        this.form.status = String(d.status || "0")
        this.form.remark = d.remark || ""
        this.form.itemList = (d.itemList || []).map(item => ({
          itemId: item.itemId,
          selectId: item.selectId,
          goodsId: item.goodsId,
          goodsName: item.goodsName,
          iconUrl: item.iconUrl,
          buyPrice: item.buyPrice === null || item.buyPrice === undefined ? 0 : Number(item.buyPrice),
          buyQuantity: item.buyQuantity === null || item.buyQuantity === undefined ? 1 : Number(item.buyQuantity),
          wearInput: Array.isArray(item.wearRanges) ? item.wearRanges.join(",") : ""
        }))
        this.$nextTick(() => this.syncGoodsSelection())
      })
    },
    syncGoodsSelection() {
      const picked = new Set(this.form.itemList.map(i => String(i.goodsId)))
      if (!this.$refs.goodsTable) return
      this.goodsSelectionSyncing = true
      this.$refs.goodsTable.clearSelection()
      this.goodsOptions.forEach(row => {
        if (picked.has(String(row.goodsId))) {
          this.$refs.goodsTable.toggleRowSelection(row, true)
        }
      })
      this.$nextTick(() => {
        this.goodsSelectionSyncing = false
      })
    },
    handleGoodsSelectionChange(rows) {
      if (this.goodsSelectionSyncing) return
      const selectedMap = new Map(rows.map(item => [String(item.goodsId), item]))
      const preserved = this.form.itemList.filter(item => selectedMap.has(String(item.goodsId)))
      const exists = new Set(preserved.map(item => String(item.goodsId)))
      rows.forEach(row => {
        const key = String(row.goodsId)
        if (exists.has(key)) return
        preserved.push({
          selectId: row.selectId,
          goodsId: row.goodsId,
          goodsName: row.goodsName,
          iconUrl: row.iconUrl,
          buyPrice: row.normalFloorPrice === null || row.normalFloorPrice === undefined ? 0 : Number(row.normalFloorPrice),
          buyQuantity: 1,
          wearInput: row.normalRangeLabel || ""
        })
      })
      this.form.itemList = preserved
    },
    submitForm() {
      this.$refs.taskForm.validate(valid => {
        if (!valid) return
        this.dialog.submitting = true
        const payload = {
          taskId: this.form.taskId,
          taskName: this.form.taskName,
          monitorIntervalSec: this.form.monitorIntervalSec,
          restIntervalSec: this.form.restIntervalSec,
          status: this.form.status,
          remark: this.form.remark,
          itemList: this.form.itemList.map(item => ({
            itemId: item.itemId,
            selectId: item.selectId,
            goodsId: item.goodsId,
            goodsName: item.goodsName,
            iconUrl: item.iconUrl,
            buyPrice: item.buyPrice,
            buyQuantity: item.buyQuantity,
            enabled: "1",
            wearRanges: String(item.wearInput || "")
              .replace(/\uFF0C/g, ",")
              .split(",")
              .map(v => v.trim())
              .filter(v => !!v)
          }))
        }
        const req = payload.taskId ? updateSniperTask(payload) : addSniperTask(payload)
        req.then(() => {
          this.$modal.msgSuccess(payload.taskId ? "修改成功" : "新增成功")
          this.dialog.open = false
          this.getList()
        }).finally(() => { this.dialog.submitting = false })
      })
    },
    handleRemove(row) {
      this.$modal.confirm("确认删除该任务吗？").then(() => removeSniperTask(row.taskId)).then(() => {
        this.$modal.msgSuccess("删除成功")
        this.getList()
      }).catch(() => {})
    },
    formatMoney(v) {
      if (v === null || v === undefined || v === "") return "-"
      const n = Number(v)
      return Number.isNaN(n) ? "-" : n.toFixed(2)
    }
  }
}
</script>

<style scoped>
.item-cell { display: flex; align-items: center; gap: 8px; }
.item-thumb { width: 28px; height: 28px; object-fit: cover; border-radius: 4px; border: 1px solid #ebeef5; }
</style>

