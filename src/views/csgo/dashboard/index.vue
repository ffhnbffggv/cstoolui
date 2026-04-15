<template>
  <div class="trade-dashboard app-container" v-loading="loading">
    <section class="hero-panel soft-card">
      <div class="hero-metrics">
        <div class="hero-metrics-row">
          <article class="metric-pill lilac">
            <span class="metric-icon" aria-hidden="true"></span>
            <span>累计购买金额</span>
            <strong>{{ formatMoney(totals.buyAmount) }}</strong>
          </article>
          <article class="metric-pill peach">
            <span class="metric-icon" aria-hidden="true"></span>
            <span>累计出售金额</span>
            <strong>{{ formatMoney(totals.saleAmount) }}</strong>
          </article>
          <article class="metric-pill mint">
            <span class="metric-icon" aria-hidden="true"></span>
            <span>累计实际到账</span>
            <strong>{{ formatMoney(totals.actualIncome) }}</strong>
          </article>
          <article class="metric-pill profit">
            <span class="metric-icon" aria-hidden="true"></span>
            <span>累计利润</span>
            <strong :class="profitClass(totals.profit)">{{ formatProfit(totals.profit) }}</strong>
          </article>
        </div>
        <div class="hero-actions">
          <span>更新时间：{{ dashboard.generatedAt || "-" }}</span>
          <el-button type="primary" size="mini" icon="el-icon-refresh" @click="loadDashboard">刷新</el-button>
        </div>
      </div>
    </section>

    <section class="insight-strip">
      <article v-for="card in insightCards" :key="card.key" class="insight-card soft-card">
        <div class="insight-head">
          <div class="insight-title">{{ card.label }}</div>
          <span class="insight-icon" :class="'icon-' + card.key" aria-hidden="true"></span>
        </div>
        <div class="insight-value" :class="card.profit ? profitClass(card.value) : ''">
          {{ card.formatter(card.value) }}
        </div>
        <div class="insight-tip">{{ card.tip }}</div>
      </article>
    </section>

    <section class="period-grid">
      <article v-for="item in periods" :key="item.key" class="period-card soft-card">
        <div class="period-head">
          <span>{{ item.label }}</span>
          <strong :class="profitClass(item.profit)">{{ formatProfit(item.profit) }}</strong>
        </div>
        <div class="period-metrics">
          <div class="metric-row">
            <span>购买数量</span>
            <b>{{ item.buyCount || 0 }}</b>
          </div>
          <div class="metric-row">
            <span>购买金额</span>
            <b>{{ formatMoney(item.buyAmount) }}</b>
          </div>
          <div class="metric-row">
            <span>出售数量</span>
            <b>{{ item.saleCount || 0 }}</b>
          </div>
          <div class="metric-row">
            <span>出售金额</span>
            <b>{{ formatMoney(item.saleAmount) }}</b>
          </div>
          <div class="metric-row">
            <span>实际到账</span>
            <b>{{ formatMoney(item.actualIncome) }}</b>
          </div>
        </div>
      </article>
    </section>

    <el-row :gutter="16" class="chart-row">
      <el-col :xs="24" :lg="14">
        <div class="chart-card soft-card">
          <div class="card-title">近 30 天金额走势</div>
          <div ref="amountChart" class="chart-box"></div>
        </div>
      </el-col>
      <el-col :xs="24" :lg="10">
        <div class="chart-card soft-card">
          <div class="card-title">近 30 天数量走势</div>
          <div ref="countChart" class="chart-box"></div>
        </div>
      </el-col>
    </el-row>

    <section class="items-table-wrap soft-card">
      <div class="card-title">物品总计买卖统计</div>
      <el-table
        v-if="itemStats.length"
        :data="itemStats"
        class="soft-table"
        max-height="520"
        size="small"
        :header-cell-style="{ background: '#f4efff', color: '#5a4f85' }"
      >
        <el-table-column label="物品" prop="itemName" min-width="280" show-overflow-tooltip />
        <el-table-column label="买入数" prop="buyCount" width="90" align="center" />
        <el-table-column label="买入金额" min-width="120" align="right">
          <template slot-scope="scope">
            {{ formatMoney(scope.row.buyAmount) }}
          </template>
        </el-table-column>
        <el-table-column label="卖出数" prop="saleCount" width="90" align="center" />
        <el-table-column label="卖出金额" min-width="120" align="right">
          <template slot-scope="scope">
            {{ formatMoney(scope.row.saleAmount) }}
          </template>
        </el-table-column>
        <el-table-column label="实际到账" min-width="120" align="right">
          <template slot-scope="scope">
            {{ formatMoney(scope.row.actualIncome) }}
          </template>
        </el-table-column>
        <el-table-column label="利润" min-width="120" align="right">
          <template slot-scope="scope">
            <span :class="profitClass(scope.row.profit)">{{ formatProfit(scope.row.profit) }}</span>
          </template>
        </el-table-column>
      </el-table>
      <div v-else class="empty-state">暂无买卖记录</div>
    </section>
  </div>
</template>

<script>
import * as echarts from "echarts"
import { getTradeDashboardSummary } from "@/api/csgo/tradeRecord"

export default {
  name: "CsgoTradeDashboard",
  data() {
    return {
      loading: false,
      dashboard: {
        generatedAt: "",
        periods: [],
        trend: [],
        itemStats: [],
        totals: {}
      },
      amountChart: null,
      countChart: null
    }
  },
  computed: {
    periods() {
      return this.dashboard.periods || []
    },
    trend() {
      return this.dashboard.trend || []
    },
    itemStats() {
      return this.dashboard.itemStats || []
    },
    totals() {
      return this.dashboard.totals || {}
    },
    insightCards() {
      const buyCount = this.toNumber(this.totals.buyCount)
      const saleCount = this.toNumber(this.totals.saleCount)
      const buyAmount = this.toNumber(this.totals.buyAmount)
      const actualIncome = this.toNumber(this.totals.actualIncome)
      const totalProfit = this.toNumber(this.totals.profit)
      const last30 = this.periods.find(item => item && item.key === "last30") || {}
      const last30Profit = this.toNumber(last30.profit)
      return [
        {
          key: "turnoverRate",
          label: "出售转化率",
          value: buyCount <= 0 ? 0 : (saleCount / buyCount) * 100,
          formatter: this.formatPercent,
          tip: "累计卖出数量 / 累计买入数量"
        },
        {
          key: "netRate",
          label: "净回款率",
          value: buyAmount <= 0 ? 0 : (actualIncome / buyAmount) * 100,
          formatter: this.formatPercent,
          tip: "累计实际到账 / 累计买入金额"
        },
        {
          key: "dailyProfit",
          label: "近30天日均利润",
          value: last30Profit / 30,
          formatter: this.formatProfit,
          tip: "按近三十天利润均摊",
          profit: true
        },
        {
          key: "saleAvgProfit",
          label: "单笔平均利润",
          value: saleCount <= 0 ? 0 : totalProfit / saleCount,
          formatter: this.formatProfit,
          tip: "累计利润 / 累计出售笔数",
          profit: true
        }
      ]
    }
  },
  mounted() {
    this.loadDashboard()
    window.addEventListener("resize", this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.handleResize)
    this.disposeCharts()
  },
  methods: {
    loadDashboard() {
      this.loading = true
      getTradeDashboardSummary().then(response => {
        this.dashboard = response.data || {}
        this.$nextTick(() => {
          this.renderCharts()
        })
      }).finally(() => {
        this.loading = false
      })
    },
    renderCharts() {
      this.renderAmountChart()
      this.renderCountChart()
    },
    renderAmountChart() {
      if (!this.$refs.amountChart) {
        return
      }
      if (!this.amountChart) {
        this.amountChart = echarts.init(this.$refs.amountChart)
      }
      this.amountChart.setOption({
        tooltip: {
          trigger: "axis",
          backgroundColor: "rgba(255,255,255,0.96)",
          borderColor: "rgba(140,124,240,0.22)",
          borderWidth: 1,
          textStyle: { color: "#4c426f" },
          extraCssText: "border-radius:12px;box-shadow:0 8px 24px rgba(127,110,204,0.16);"
        },
        legend: { top: 0, icon: "roundRect", itemWidth: 12, itemHeight: 8, textStyle: { color: "#6f6697" } },
        grid: { left: 42, right: 18, top: 42, bottom: 22 },
        xAxis: {
          type: "category",
          boundaryGap: false,
          axisLine: { lineStyle: { color: "rgba(151,136,220,0.42)" } },
          axisLabel: { color: "#7f76a8" },
          data: this.trend.map(item => item.label)
        },
        yAxis: {
          type: "value",
          axisLine: { show: false },
          splitLine: { lineStyle: { color: "rgba(140,124,240,0.10)" } },
          axisLabel: { color: "#8b82af" }
        },
        series: [
          {
            name: "购买金额",
            type: "line",
            smooth: true,
            symbolSize: 6,
            lineStyle: { width: 2.2, color: "#72c39c" },
            itemStyle: { color: "#72c39c" },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "rgba(114,195,156,0.24)" },
                { offset: 1, color: "rgba(114,195,156,0.02)" }
              ])
            },
            data: this.trend.map(item => this.toNumber(item.buyAmount))
          },
          {
            name: "出售金额",
            type: "line",
            smooth: true,
            symbolSize: 6,
            lineStyle: { width: 2.2, color: "#f0b574" },
            itemStyle: { color: "#f0b574" },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "rgba(240,181,116,0.24)" },
                { offset: 1, color: "rgba(240,181,116,0.02)" }
              ])
            },
            data: this.trend.map(item => this.toNumber(item.saleAmount))
          },
          {
            name: "利润",
            type: "line",
            smooth: true,
            symbolSize: 6,
            lineStyle: { width: 2.2, color: "#8c7cf0" },
            itemStyle: { color: "#8c7cf0" },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "rgba(140,124,240,0.22)" },
                { offset: 1, color: "rgba(140,124,240,0.02)" }
              ])
            },
            data: this.trend.map(item => this.toNumber(item.profit))
          }
        ]
      }, true)
    },
    renderCountChart() {
      if (!this.$refs.countChart) {
        return
      }
      if (!this.countChart) {
        this.countChart = echarts.init(this.$refs.countChart)
      }
      this.countChart.setOption({
        tooltip: {
          trigger: "axis",
          backgroundColor: "rgba(255,255,255,0.96)",
          borderColor: "rgba(140,124,240,0.22)",
          borderWidth: 1,
          textStyle: { color: "#4c426f" },
          extraCssText: "border-radius:12px;box-shadow:0 8px 24px rgba(127,110,204,0.16);"
        },
        legend: { top: 0, icon: "roundRect", itemWidth: 12, itemHeight: 8, textStyle: { color: "#6f6697" } },
        grid: { left: 38, right: 14, top: 42, bottom: 22 },
        xAxis: {
          type: "category",
          data: this.trend.map(item => item.label),
          axisLine: { lineStyle: { color: "rgba(151,136,220,0.42)" } },
          axisLabel: { color: "#7f76a8" }
        },
        yAxis: {
          type: "value",
          minInterval: 1,
          axisLine: { show: false },
          splitLine: { lineStyle: { color: "rgba(140,124,240,0.10)" } },
          axisLabel: { color: "#8b82af" }
        },
        series: [
          {
            name: "购买数量",
            type: "bar",
            barMaxWidth: 16,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "#8ddbb2" },
                { offset: 1, color: "#70c49a" }
              ]),
              borderRadius: [8, 8, 0, 0]
            },
            data: this.trend.map(item => this.toNumber(item.buyCount))
          },
          {
            name: "出售数量",
            type: "bar",
            barMaxWidth: 16,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "#ffd29a" },
                { offset: 1, color: "#f0b574" }
              ]),
              borderRadius: [8, 8, 0, 0]
            },
            data: this.trend.map(item => this.toNumber(item.saleCount))
          }
        ]
      }, true)
    },
    handleResize() {
      if (this.amountChart) {
        this.amountChart.resize()
      }
      if (this.countChart) {
        this.countChart.resize()
      }
    },
    disposeCharts() {
      if (this.amountChart) {
        this.amountChart.dispose()
        this.amountChart = null
      }
      if (this.countChart) {
        this.countChart.dispose()
        this.countChart = null
      }
    },
    toNumber(value) {
      if (value === null || value === undefined || value === "") {
        return 0
      }
      const number = Number(value)
      return Number.isNaN(number) ? 0 : number
    },
    formatMoney(value) {
      return this.toNumber(value).toFixed(2)
    },
    formatProfit(value) {
      const number = this.toNumber(value)
      if (number > 0) {
        return "+" + number.toFixed(2)
      }
      if (number < 0) {
        return number.toFixed(2)
      }
      return "0.00"
    },
    formatPercent(value) {
      return this.toNumber(value).toFixed(2) + "%"
    },
    profitClass(value) {
      const number = this.toNumber(value)
      if (number > 0) {
        return "profit-positive"
      }
      if (number < 0) {
        return "profit-negative"
      }
      return ""
    }
  }
}
</script>

<style lang="scss" scoped>
.trade-dashboard {
  --bg: #f7f8fd;
  --card-bg: rgba(255, 255, 255, 0.86);
  --ink: #342e55;
  --muted: #7f77a5;
  --lavender: #8c7cf0;
  --lavender-soft: #c6b9ff;
  --mint: #79c9a3;
  --warm: #f0b574;
  --shadow-soft: 0 10px 24px rgba(127, 112, 189, 0.12);
  --shadow-float: 0 16px 38px rgba(135, 119, 202, 0.14);
  min-height: calc(100vh - 84px);
  color: var(--ink);
  position: relative;
  overflow: hidden;
  padding-bottom: 8px;
  background:
    radial-gradient(circle at 9% 1%, rgba(198, 185, 255, 0.46), transparent 32%),
    radial-gradient(circle at 95% 8%, rgba(255, 211, 230, 0.44), transparent 30%),
    radial-gradient(circle at 16% 88%, rgba(210, 241, 226, 0.34), transparent 35%),
    linear-gradient(180deg, #fcfcff 0%, var(--bg) 100%);
}

.trade-dashboard::before,
.trade-dashboard::after {
  content: "";
  position: absolute;
  border-radius: 999px;
  z-index: 0;
  pointer-events: none;
}

.trade-dashboard::before {
  width: 280px;
  height: 280px;
  right: -84px;
  top: -110px;
  background: radial-gradient(circle, rgba(198, 185, 255, 0.34), rgba(198, 185, 255, 0));
}

.trade-dashboard::after {
  width: 320px;
  height: 320px;
  left: -124px;
  bottom: -164px;
  background: radial-gradient(circle, rgba(255, 212, 233, 0.3), rgba(255, 212, 233, 0));
}

.soft-card {
  background: var(--card-bg);
  border-radius: 22px;
  box-shadow: var(--shadow-float);
  border: none;
  backdrop-filter: blur(10px);
  position: relative;
  z-index: 1;
}

.hero-panel {
  padding: 14px 14px 12px;
  overflow: hidden;
  background:
    linear-gradient(115deg, rgba(199, 188, 255, 0.22), rgba(255, 223, 241, 0.15) 56%, rgba(255, 255, 255, 0.45)),
    rgba(255, 255, 255, 0.9);
}

.hero-panel::after {
  content: "";
  position: absolute;
  right: -34px;
  bottom: -48px;
  width: 170px;
  height: 170px;
  border-radius: 46% 54% 52% 48%;
  background: radial-gradient(circle at 36% 28%, rgba(198, 185, 255, 0.42), rgba(255, 224, 240, 0.18) 66%, rgba(255, 255, 255, 0));
  pointer-events: none;
}

.hero-metrics {
  display: grid;
  gap: 9px;
}

.hero-metrics-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 11px;
}

.metric-pill {
  border-radius: 14px;
  padding: 12px 14px;
  min-height: 86px;
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
}

.metric-pill::after {
  content: "";
  position: absolute;
  right: -12px;
  top: -10px;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  opacity: 0.5;
  transform: rotate(18deg);
}

.metric-pill > span:not(.metric-icon) {
  display: block;
  font-size: 12px;
  color: #6f6697;
  margin-bottom: 4px;
}

.metric-icon {
  width: 22px;
  height: 22px;
  display: inline-block;
  margin-bottom: 7px;
  border-radius: 7px;
  box-shadow: var(--shadow-soft);
}

.metric-pill strong {
  display: block;
  font-size: 22px;
  line-height: 1.1;
  color: #3d3560;
  letter-spacing: 0.2px;
}

.metric-pill.lilac {
  background: linear-gradient(135deg, rgba(198, 185, 255, 0.62), rgba(255, 255, 255, 0.86));
}

.metric-pill.lilac .metric-icon {
  background: linear-gradient(145deg, #9f93ff, #d6ccff);
}

.metric-pill.lilac::after {
  background: linear-gradient(135deg, rgba(151, 136, 220, 0.38), rgba(151, 136, 220, 0));
}

.metric-pill.peach {
  background: linear-gradient(135deg, rgba(255, 214, 177, 0.58), rgba(255, 255, 255, 0.86));
}

.metric-pill.peach .metric-icon {
  background: linear-gradient(145deg, #ffd19f, #ffe4c7);
}

.metric-pill.peach::after {
  background: linear-gradient(135deg, rgba(245, 178, 109, 0.34), rgba(245, 178, 109, 0));
}

.metric-pill.mint {
  background: linear-gradient(135deg, rgba(206, 240, 210, 0.64), rgba(255, 255, 255, 0.86));
}

.metric-pill.mint .metric-icon {
  background: linear-gradient(145deg, #86d5ae, #b6ecd3);
}

.metric-pill.mint::after {
  background: linear-gradient(135deg, rgba(110, 188, 148, 0.3), rgba(110, 188, 148, 0));
}

.metric-pill.profit {
  background: linear-gradient(135deg, rgba(233, 203, 255, 0.64), rgba(255, 255, 255, 0.86));
}

.metric-pill.profit .metric-icon {
  background: linear-gradient(145deg, #c6b2ff, #efdeff);
}

.metric-pill.profit::after {
  background: linear-gradient(135deg, rgba(181, 140, 236, 0.34), rgba(181, 140, 236, 0));
}

.hero-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
  color: var(--muted);
  font-size: 12px;
}

.hero-actions .el-button {
  border: none;
  border-radius: 11px;
  background: linear-gradient(130deg, #8f82f3, #c7b8ff);
  box-shadow: 0 8px 20px rgba(142, 124, 223, 0.28);
}

.insight-strip {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.insight-card {
  padding: 14px 14px 12px;
  border-radius: 16px;
  background:
    radial-gradient(circle at 94% 8%, rgba(222, 206, 255, 0.34), rgba(222, 206, 255, 0)),
    linear-gradient(145deg, rgba(255, 255, 255, 0.92), rgba(246, 241, 255, 0.8));
}

.insight-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.insight-title {
  font-size: 12px;
  color: #8b83ad;
}

.insight-icon {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  display: inline-block;
  box-shadow: var(--shadow-soft);
}

.insight-icon.icon-turnoverRate {
  background: linear-gradient(145deg, #a79cf8, #d7ccff);
}

.insight-icon.icon-netRate {
  background: linear-gradient(145deg, #89d6af, #c3f0db);
}

.insight-icon.icon-dailyProfit {
  background: linear-gradient(145deg, #ffcb9a, #ffe5cc);
}

.insight-icon.icon-saleAvgProfit {
  background: linear-gradient(145deg, #c9bcff, #efdfff);
}

.insight-value {
  margin-top: 6px;
  font-size: 23px;
  font-weight: 600;
  color: #3f3762;
}

.insight-tip {
  margin-top: 4px;
  font-size: 12px;
  color: #958eb4;
}

.period-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.period-card {
  padding: 14px;
  border-radius: 16px;
  overflow: hidden;
  background:
    radial-gradient(circle at 100% 0%, rgba(210, 194, 255, 0.38), transparent 46%),
    linear-gradient(145deg, rgba(255, 255, 255, 0.93), rgba(244, 240, 255, 0.8));
}

.period-card::after {
  content: "";
  position: absolute;
  right: -14px;
  bottom: -26px;
  width: 66px;
  height: 66px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(198, 185, 255, 0.38), rgba(198, 185, 255, 0));
}

.period-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;
}

.period-head span {
  font-weight: 600;
  font-size: 15px;
  color: #4f4677;
}

.period-head strong {
  font-size: 18px;
  letter-spacing: 0.2px;
}

.period-metrics {
  display: grid;
  gap: 8px;
}

.metric-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #7e76a4;
}

.metric-row b {
  font-weight: 600;
  color: #433a67;
}

.chart-row {
  margin-top: 12px;
}

.chart-card {
  padding: 14px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 100% 0%, rgba(255, 210, 236, 0.34), transparent 38%),
    radial-gradient(circle at 0% 100%, rgba(198, 185, 255, 0.2), transparent 32%),
    linear-gradient(145deg, rgba(255, 255, 255, 0.94), rgba(243, 238, 255, 0.82));
}

.card-title {
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #514778;
  position: relative;
  padding-left: 11px;
}

.card-title::before {
  content: "";
  position: absolute;
  left: 0;
  top: 3px;
  width: 4px;
  height: 14px;
  border-radius: 999px;
  background: linear-gradient(180deg, #8c7cf0, #d0c5ff);
}

.chart-box {
  height: 318px;
}

.items-table-wrap {
  margin-top: 12px;
  padding: 14px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 100% 0%, rgba(198, 185, 255, 0.3), transparent 30%),
    linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(245, 242, 255, 0.86));
}

.soft-table {
  border-radius: 12px;
  overflow: hidden;
}

.soft-table::v-deep .el-table {
  background: transparent;
}

.soft-table::v-deep .el-table::before {
  display: none;
}

.soft-table::v-deep .el-table__header-wrapper th {
  background: linear-gradient(135deg, #efe9ff, #f7f3ff) !important;
}

.soft-table::v-deep .el-table__row {
  background: transparent;
}

.soft-table::v-deep .el-table__body tr:hover > td {
  background: rgba(198, 185, 255, 0.16) !important;
}

.soft-table::v-deep .el-table th,
.soft-table::v-deep .el-table td {
  border-bottom-color: rgba(140, 124, 240, 0.1);
}

.empty-state {
  padding: 40px 0 28px;
  color: #8c86ad;
  text-align: center;
}

.profit-positive {
  color: #f25f72 !important;
  font-weight: 600;
}

.profit-negative {
  color: #3da96f !important;
  font-weight: 600;
}

@media (max-width: 1280px) {
  .hero-metrics-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .period-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .insight-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .hero-metrics-row {
    grid-template-columns: 1fr;
  }

  .insight-strip,
  .period-grid {
    grid-template-columns: 1fr;
  }

  .chart-box {
    height: 288px;
  }
}
</style>
