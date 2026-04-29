<template>
  <div id="app">
    <el-container style="height: 100vh">
      <el-aside width="200px" style="background-color: #545c64">
        <el-menu
          :default-active="$route.path"
          class="el-menu-vertical"
          background-color="#545c64"
          text-color="#fff"
          active-text-color="#ffd04b"
          router
        >
          <div class="logo-container">
            <h2 style="color: #fff; text-align: center; padding: 20px 0;">JobPilot</h2>
          </div>
          <el-menu-item index="/">
            <el-icon><HomeFilled /></el-icon>
            <span>首页仪表盘</span>
          </el-menu-item>
          <el-menu-item index="/jobs">
            <el-icon><Briefcase /></el-icon>
            <span>岗位列表</span>
          </el-menu-item>
          <el-menu-item index="/jobs/add">
            <el-icon><Plus /></el-icon>
            <span>添加岗位</span>
          </el-menu-item>
          <el-menu-item index="/applications">
            <el-icon><Document /></el-icon>
            <span>投递记录</span>
          </el-menu-item>
          <el-menu-item index="/settings">
            <el-icon><Setting /></el-icon>
            <span>规则设置</span>
          </el-menu-item>
          <el-menu-item index="/settings/email">
            <el-icon><Message /></el-icon>
            <span>邮箱设置</span>
          </el-menu-item>
          <el-menu-item index="/notifications">
            <el-icon><ChatLineSquare /></el-icon>
            <span>邮件通知</span>
          </el-menu-item>
        </el-menu>
      </el-aside>
      <el-container>
        <el-header style="background-color: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="display: flex; justify-content: space-between; align-items: center; height: 100%;">
            <h3>智能自动求职投递助手</h3>
            <el-tag type="success">系统运行中</el-tag>
          </div>
        </el-header>
        <el-main style="background-color: #f5f5f5;">
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import {
  HomeFilled,
  Briefcase,
  Plus,
  Document,
  Setting,
  Message,
  ChatLineSquare
} from '@element-plus/icons-vue'
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

.logo-container {
  border-bottom: 1px solid #676767;
}
</style>
