<template>
  <div class="app-container">
    <el-card shadow="never" class="header-card">
      <div class="header-title">CSGO助手更新日志</div>
      <div class="header-subtitle">遵循语义化版本（MAJOR.MINOR.PATCH），每条记录保持简短，时间为北京时间（UTC+8）并精确到秒。</div>
    </el-card>

    <el-timeline>
      <el-timeline-item
        v-for="item in changelogList"
        :key="item.version"
        :timestamp="item.date"
        placement="top"
        :type="item.type"
      >
        <el-card shadow="hover">
          <div class="version-row">
            <span class="version">{{ item.version }}</span>
            <el-tag size="mini" effect="plain">{{ item.kind }}</el-tag>
          </div>
          <div class="summary">{{ item.summary }}</div>
        </el-card>
      </el-timeline-item>
    </el-timeline>
  </div>
</template>

<script>
export default {
  name: "CsgoChangelog",
  data() {
    return {
      changelogList: [
        {
          version: "1.4.15",
          date: "2026-04-09 19:33:12",
          kind: "MINOR",
          type: "primary",
          summary: "手动上架页增强：刷新后按 progress_text 实时更新上架平台与上架/下架按钮；磨损、交易状态、已上架平台和操作按钮样式优化。新增“扫货任务（选品/任务管理）”与“扫货脚本管理”菜单及前端占位页面。"
        },
        {
          version: "1.4.14",
          date: "2026-04-09 18:43:00",
          kind: "MINOR",
          type: "primary",
          summary: "手动上架增强：快速上架弹窗加宽并显示图片/购买价/利润，磨损定价支持区间折叠；后端磨损定价按 goods_id+磨损区间分组复用请求，卖单查询不足5档自动翻页并保持3秒频率。"
        },
        {
          version: "1.4.13",
          date: "2026-04-09 18:06:00",
          kind: "MINOR",
          type: "primary",
          summary: "手动上架功能增强：快速上架弹窗新增平台账号/纯文本备注/磨损定价子窗与状态流转（编辑中、已定价、未定价），磨损区间与压价值支持数据库持久化，操作列改为未上架显示上架、已上架显示下架；并清理测试表。"
        },
        {
          version: "1.4.12",
          date: "2026-04-08 21:53:00",
          kind: "MINOR",
          type: "primary",
          summary: "新增一级菜单“通知管理”（位于更新日志上方），支持飞书Webhook配置与消息推送测试。"
        },
        {
          version: "1.4.11",
          date: "2026-04-08 21:40:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架同步库存接口改为新版 steam_inventory 参数模板：page_size=500，并补充 fast_supply=0、appid=730。"
        },
        {
          version: "1.4.10",
          date: "2026-04-08 21:34:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架同步库存增加20秒点击冷却（前后端双重限制），并继续按最新一次同步结果更新库存数据。"
        },
        {
          version: "1.4.9",
          date: "2026-04-08 21:20:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架库存同步接口参数更新：steam_inventory 增加 force_ware=0。"
        },
        {
          version: "1.4.8",
          date: "2026-04-08 21:12:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架页优化：物品名称优先取 BUFF name 中文、表格新增物品图片、默认自动选中一个 Steam 账号、磨损列宽扩大并补充浅灰色列线，同时移除 Steam求购价与UU出售列。"
        },
        {
          version: "1.4.7",
          date: "2026-04-08 20:53:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架库存查询接口切换为 steam_inventory 新参数模板（含 steamid/fold/search），并补充 name、tradable_text 的 Unicode 转中文显示处理。"
        },
        {
          version: "1.4.6",
          date: "2026-04-08 20:08:00",
          kind: "PATCH",
          type: "success",
          summary: "手动上架同步流程调整为“先刷新通知再查库存”：库存接口改为 page_size=100 并移除 sort_by/state；新增重复分页去重、tradable_text 原样展示、icon_url 与 goods_id 物品字典去重入库。"
        },
        {
          version: "1.4.5",
          date: "2026-04-08 19:34:40",
          kind: "PATCH",
          type: "success",
          summary: "新增《Steamauto手动上架流程与接口梳理》文档，并在手动上架页增加运行日志按钮与实时日志查看窗口。"
        },
        {
          version: "1.4.4",
          date: "2026-04-08 19:24:10",
          kind: "PATCH",
          type: "success",
          summary: "手动上架新增运行日志按钮与日志弹窗，后端补充执行流程与接口日志查询接口，便于排查同步库存与上架问题。"
        },
        {
          version: "1.4.3",
          date: "2026-04-08 19:12:45",
          kind: "PATCH",
          type: "success",
          summary: "补齐手动上架后端接口并实现同步库存、磨损区间快速定价与定价上架流程，修复 /csgo/listing/manual/list 404。"
        },
        {
          version: "1.4.2",
          date: "2026-04-08 18:41:02",
          kind: "PATCH",
          type: "success",
          summary: "手动上架筛选区恢复原布局结构，同时保留字号间距优化与STEAM账号有效性自动展示。"
        },
        {
          version: "1.4.1",
          date: "2026-04-08 18:31:20",
          kind: "PATCH",
          type: "success",
          summary: "优化手动上架筛选区布局与字号，并将登录状态改为自动展示所选STEAM账号有效性。"
        },
        {
          version: "1.4.0",
          date: "2026-04-08 18:10:00",
          kind: "MINOR",
          type: "primary",
          summary: "新增“库存上架”菜单前端构建：包含“手动上架”“自动上架”页面及对应后端接口占位。"
        },
        {
          version: "1.3.5",
          date: "2026-04-08 18:02:37",
          kind: "PATCH",
          type: "success",
          summary: "自动发货日志弹窗宽度扩大 15%，提升横向阅读空间。"
        },
        {
          version: "1.3.4",
          date: "2026-04-08 17:52:09",
          kind: "PATCH",
          type: "success",
          summary: "自动发货日志绿色字体亮度下调约 50%，降低长时间阅读视觉刺激。"
        },
        {
          version: "1.3.3",
          date: "2026-04-08 17:41:42",
          kind: "PATCH",
          type: "success",
          summary: "自动发货日志显示风格调整为黑底绿字，提升终端风格可读性。"
        },
        {
          version: "1.3.2",
          date: "2026-04-08 17:38:24",
          kind: "PATCH",
          type: "success",
          summary: "优化自动发货日志弹窗体验：打开默认定位最新日志、用户手动上滑后不再强制回底，并过滤 ANSI 颜色码显示。"
        },
        {
          version: "1.3.1",
          date: "2026-04-08 17:22:35",
          kind: "PATCH",
          type: "success",
          summary: "修复自动发货在启用平台代理时 BuffAccount.session 缺失导致的崩溃，保持 Steamauto 自动发货流程与平台代理联动。"
        },
        {
          version: "1.3.0",
          date: "2026-04-08 15:05:20",
          kind: "MINOR",
          type: "primary",
          summary: "新增“自动发货”一级菜单：支持任务新增、开启/停止、日志查看与删除，默认轮询300秒并使用平台账号绑定代理执行。"
        },
        {
          version: "1.2.1",
          date: "2026-04-08 14:28:40",
          kind: "PATCH",
          type: "success",
          summary: "修复Steam账号测试在会话有效但未返回新token时误报失败，改为优先复用已保存token并保持Steamauto一致校验流程。"
        },
        {
          version: "1.2.0",
          date: "2026-04-08 09:33:32",
          kind: "MINOR",
          type: "primary",
          summary: "新增一级菜单“更新日志”，并补充站内版本变更记录页面。"
        },
        {
          version: "1.1.1",
          date: "2026-04-08 09:30:15",
          kind: "PATCH",
          type: "success",
          summary: "调整一级菜单顺序：代理管理、下单账号、扫货账号、交易记录。"
        },
        {
          version: "1.1.0",
          date: "2026-04-08 09:17:30",
          kind: "MINOR",
          type: "warning",
          summary: "完成交易记录菜单拆分（购买记录/出售记录）与账号用途分层。"
        }
      ]
    }
  }
}
</script>

<style scoped>
.header-card {
  margin-bottom: 16px;
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.header-subtitle {
  color: #606266;
  font-size: 13px;
}

.version-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.version {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.summary {
  color: #606266;
  line-height: 1.6;
}
</style>
