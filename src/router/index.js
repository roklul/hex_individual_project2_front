import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ROLES } from '@/constants'

// meta.requiresAuth：需登入；meta.roles：限定角色（member／organizer）
const routes = [
  // ---------- 前台（會員端） ----------
  { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
  {
    path: '/events',
    name: 'events',
    component: () => import('@/views/EventListView.vue'),
    meta: { title: '活動列表' },
  },
  {
    path: '/events/:id',
    name: 'event-detail',
    component: () => import('@/views/EventDetailView.vue'),
    props: true,
    meta: { title: '活動詳情' },
  },
  {
    path: '/tickets',
    name: 'my-tickets',
    component: () => import('@/views/MyTicketsView.vue'),
    meta: { title: '我的票夾', requiresAuth: true, roles: [ROLES.MEMBER] },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登入', guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { title: '註冊', guestOnly: true },
  },

  // ---------- 主辦方後台 ----------
  {
    path: '/organizer',
    name: 'organizer',
    component: () => import('@/views/organizer/OrganizerDashboardView.vue'),
    meta: { title: '主辦方後台', requiresAuth: true, roles: [ROLES.ORGANIZER] },
  },
  {
    path: '/organizer/scan',
    name: 'organizer-scan',
    component: () => import('@/views/organizer/TicketScanView.vue'),
    meta: { title: '掃碼驗票', requiresAuth: true, roles: [ROLES.ORGANIZER] },
  },

  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  linkActiveClass: 'active',
  scrollBehavior: () => ({ top: 0 }),
})

// Navigation Guard：依登入狀態與角色控管權限
router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
    return { name: 'home' }
  }
  if (to.meta.guestOnly && auth.isLoggedIn) {
    return { name: auth.isOrganizer ? 'organizer' : 'home' }
  }
})

router.afterEach((to) => {
  const base = 'CarnivalTix 奇想售票平台'
  document.title = to.meta.title ? `${to.meta.title}｜${base}` : base
})

export default router
