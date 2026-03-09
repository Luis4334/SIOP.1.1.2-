const { createApp, ref, computed, onMounted } = Vue;
const { createRouter, createWebHashHistory } = VueRouter;

function apiUrl(path){
  return path;
}

const Home = {
  template: `
    <div class="space-y-3">
      <p class="text-gray-600">Bienvenido. Usa los botones superiores para navegar.</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div class="border border-gray-200 rounded-lg p-4">
          <h3 class="font-semibold text-gray-800">Acceso rápido</h3>
          <p class="text-sm text-gray-500">Ir a reportes de ejemplo</p>
          <a href="#/reports" class="inline-flex mt-2 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Ver reportes</a>
        </div>
        <div class="border border-gray-200 rounded-lg p-4">
          <h3 class="font-semibold text-gray-800">Siguiente paso</h3>
          <p class="text-sm text-gray-500">Integraremos datos reales de tu backend.</p>
          <button class="mt-2 px-3 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium">Info</button>
        </div>
      </div>
      <div>
        <a href="#/logout" class="inline-flex mt-2 px-3 py-2 bg-gray-200 text-gray-800 rounded-lg text-sm font-medium hover:bg-gray-300">Cerrar sesión</a>
      </div>
    </div>
  `,
};

const Login = {
  setup(){
    const username = ref('');
    const password = ref('');
    const error = ref('');
    const loading = ref(false);
    const submit = async () => {
      error.value=''; loading.value=true;
      try{
        const res = await fetch(apiUrl('/api/login'),{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username: username.value, password: password.value })});
        const j = await res.json().catch(()=>({}));
        if(!res.ok){ throw new Error(j.msg || `HTTP ${res.status}`); }
        location.hash = '#/reports';
      }catch(e){ error.value = e.message || 'Error de autenticación'; }
      finally{ loading.value=false; }
    };
    return { username, password, error, loading, submit };
  },
  template: `
    <div class="max-w-sm mx-auto space-y-4">
      <h2 class="text-lg font-semibold text-gray-800">Iniciar sesión</h2>
      <input class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Usuario" v-model="username" />
      <input class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Contraseña" type="password" v-model="password" />
      <button class="w-full px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60" :disabled="loading || !username || !password" @click="submit">{{ loading?'Entrando…':'Entrar' }}</button>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
    </div>
  `
};

const Logout = {
  mounted(){
    this.$router.replace('/login');
  },
  template: `<div class="text-sm text-gray-600">Cerrando sesión…</div>`
};

// Vista de Tendencia (ECharts) reutilizando dashboard_echarts.js
const TrendView = {
  mounted(){
    try{
      // Invoca inicialización de ECharts si el script la expone; si no, intenta direct init tras un breve delay
      if (window.initTrend) {
        window.initTrend();
      } else {
        setTimeout(()=>{ if (window.initTrend) window.initTrend(); }, 200);
      }
    }catch(e){}
  },
  beforeUnmount(){
    try{
      if (window.echarts){
        const lineEl = document.getElementById('trendChartDiv');
        if (lineEl){ const inst = echarts.getInstanceByDom(lineEl); if (inst) inst.dispose(); }
      }
    }catch(e){}
  },
  methods: {
    setRange(type) {
      if (typeof window.setTrendRange === 'function') {
        window.setTrendRange(type);
      }
    }
  },
  template: `
    <div class="space-y-2 flex flex-col">
      <div class="flex items-center justify-between mb-2 border-b pb-1 shrink-0">
        <h2 class="text-lg font-semibold text-gray-800">Tendencias en Tiempo Real</h2>
        <div class="flex gap-2">
          <button @click="setRange('month')" class="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200 border">Mes</button>
          <button @click="setRange('week')" class="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200 border">Semana</button>
          <button @click="setRange('day')" class="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200 border">Día</button>
          <button @click="setRange('hour')" class="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200 border">Hora</button>
          <button @click="setRange('second')" class="px-2 py-1 text-xs rounded-md bg-gray-100 hover:bg-gray-200 border">Seg</button>
        </div>
      </div>
      <div class="bg-white border border-gray-200 rounded-xl shadow-inner w-full min-h-0">
         <div class="w-full h-[75vh] grid grid-cols-2 grid-rows-2">
            <div class="relative border-r border-b border-gray-200">
              <div id="trendChart1" class="absolute inset-0 w-full h-full"></div>
            </div>
            <div class="relative border-b border-gray-200">
              <div id="trendChart2" class="absolute inset-0 w-full h-full"></div>
            </div>
            <div class="relative border-r border-gray-200">
               <div id="trendChart3" class="absolute inset-0 w-full h-full"></div>
            </div>
            <div class="relative">
               <div id="trendChart4" class="absolute inset-0 w-full h-full"></div>
            </div>
         </div>
      </div>
    </div>
  `
};

// Configuración de alarmas (sin build, inline)
const AlarmConfig = {
  data(){ return { rows: [], msg: '', ok: true } },
  async mounted(){ await this.load(); },
  methods: {
    async load(){
      try { const r = await fetch(apiUrl('/api/alarm_config')); this.rows = await r.json(); }
      catch(e){ this.msg='Error cargando configuración'; this.ok=false; }
    },
    async save(){
      try{
        const payload = this.rows.map(r => ({ Tag:r.Tag, Nombre:r.Nombre, HH_100:r.HH_100, H_1:r.H_1, L_2:r.L_2, LL_101:r.LL_101 }));
        const r = await fetch(apiUrl('/api/alarm_config'),{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
        const j = await r.json();
        this.ok = !!j.success; this.msg = j.success ? 'Configuración guardada' : (j.message || 'Error al guardar');
        if (j.success) this.load();
      } catch(e){ this.ok=false; this.msg='Error de red al guardar'; }
    },
    fmt(v){ return (v==null)?'-':Number(v).toFixed(3); },
    statusTxt(s){ if(s===100)return'HH'; if(s===1)return'H'; if(s===2)return'L'; if(s===101)return'LL'; return'Normal'; },
    badgeClass(s){ if(s===100||s===101)return'px-2 py-1 rounded text-white bg-red-600 text-xs';
                   if(s===1||s===2)return'px-2 py-1 rounded text-white bg-yellow-600 text-xs';
                   return'px-2 py-1 rounded bg-gray-200 text-gray-700 text-xs'; },
  },
  computed: {
    canEdit(){ return true; }
  },
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-800">Configuración de Alarmas</h2>
        <button v-if="canEdit" @click="save" class="px-3 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700">Guardar</button>
      </div>
      <div class="overflow-x-auto">
        <table class="min-w-full text-sm border border-gray-200 rounded-lg">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-3 py-2 text-left">Tag</th>
              <th class="px-3 py-2 text-left">Nombre</th>
              <th class="px-3 py-2 text-right">HH_100</th>
              <th class="px-3 py-2 text-right">H_1</th>
              <th class="px-3 py-2 text-right">L_2</th>
              <th class="px-3 py-2 text-right">LL_101</th>
              <th class="px-3 py-2 text-right">Valor</th>
              <th class="px-3 py-2 text-left">Estatus</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.Tag" class="border-t">
              <td class="px-3 py-2 font-mono">{{ row.Tag }}</td>
              <td class="px-3 py-2"><input v-model="row.Nombre" type="text" class="w-44 border rounded px-2 py-1 text-sm"/></td>
              <td class="px-3 py-2 text-right"><input v-model.number="row.HH_100" type="number" step="any" class="w-24 border rounded px-2 py-1 text-right"/></td>
              <td class="px-3 py-2 text-right"><input v-model.number="row.H_1" type="number" step="any" class="w-24 border rounded px-2 py-1 text-right"/></td>
              <td class="px-3 py-2 text-right"><input v-model.number="row.L_2" type="number" step="any" class="w-24 border rounded px-2 py-1 text-right"/></td>
              <td class="px-3 py-2 text-right"><input v-model.number="row.LL_101" type="number" step="any" class="w-24 border rounded px-2 py-1 text-right"/></td>
              <td class="px-3 py-2 text-right font-mono">{{ fmt(row.Valor_actual) }}</td>
              <td class="px-3 py-2"><span :class="badgeClass(row.Estatus)">{{ statusTxt(row.Estatus) }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="msg" class="text-sm" :class="ok ? 'text-green-600' : 'text-red-600'">{{ msg }}</p>
    </div>
  `,
};

// Log de alarmas (histórico)
const AlarmLog = {
  data(){ 
    return { 
      loading: false,
      error: null,
      rows: [],
      selectedRows: new Set(),
      selectAll: false,
      page: 1,
      pageSize: 10,
      filters: {
        tag: '',
        status: '',
        start_date: '',
        end_date: '',
        start_time: '',
        end_time: ''
      }
    }; 
  },
  computed: {
    total(){
      return this.rows.length;
    },
    totalPages(){
      return Math.max(1, Math.ceil(this.total / this.pageSize));
    },
    pagedRows(){
      const p = Math.min(Math.max(1, this.page), this.totalPages);
      const startIdx = (p - 1) * this.pageSize;
      return this.rows.slice(startIdx, startIdx + this.pageSize);
    }
  },
  methods: {
    buildDateTime(d, t, endOfDay=false) {
      if (!d) return '';
      if (t) return `${d} ${t}:00`;
      return endOfDay ? `${d} 23:59:59` : `${d} 00:00:00`;
    },
    async removeAll() {
      if (!confirm('¿Está seguro que desea eliminar TODOS los registros de alarma? Esta acción no se puede deshacer.')) {
        return;
      }
      
      try {
        this.loading = true;
        const response = await fetch(apiUrl('/api/remove_all_alarms'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          }
        });
        
        if (!response.ok) {
          throw new Error('Error al eliminar todos los registros');
        }
        
        // Recargar los datos
        await this.load();
        this.selectedRows.clear();
        this.selectAll = false;
        
      } catch (e) {
        console.error('Error eliminando todos los registros:', e);
        alert('Error al eliminar todos los registros: ' + e.message);
      } finally {
        this.loading = false;
      }
    },
    
    formatDateTime(dateTimeStr) {
      return dateTimeStr || '-';
    },
    
    toggleSelectAll() {
      if (this.selectAll) {
        this.rows.forEach(row => this.selectedRows.add(row.ID));
      } else {
        this.selectedRows.clear();
      }
    },
    
    toggleRowSelection(id) {
      if (this.selectedRows.has(id)) {
        this.selectedRows.delete(id);
      } else {
        this.selectedRows.add(id);
      }
      this.selectAll = this.selectedRows.size === this.rows.length;
    },
    
    async removeSelected() {
      if (this.selectedRows.size === 0) return;
      
      if (!confirm(`¿Está seguro que desea eliminar ${this.selectedRows.size} registro(s) seleccionado(s)?`)) {
        return;
      }
      
      try {
        this.loading = true;
        const response = await fetch(apiUrl('/api/remove_alarms'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ids: Array.from(this.selectedRows)
          })
        });
        
        if (!response.ok) {
          throw new Error('Error al eliminar los registros');
        }
        
        // Recargar los datos
        await this.load();
        this.selectedRows.clear();
        this.selectAll = false;
        
      } catch (e) {
        console.error('Error eliminando registros:', e);
        alert('Error al eliminar los registros: ' + e.message);
      } finally {
        this.loading = false;
      }
    },
    
    async load() {
      try {
        this.loading = true;
        this.error = null;

        // Construir URL con parámetros de filtro
        const params = new URLSearchParams();
        if (this.filters.tag) params.append('tag', this.filters.tag);
        if (this.filters.status) params.append('status', this.filters.status);
        const startDT = this.buildDateTime(this.filters.start_date, this.filters.start_time, false);
        const endDT = this.buildDateTime(this.filters.end_date, this.filters.end_time || (this.filters.start_time && !this.filters.end_date ? this.filters.start_time : ''), true);
        if (startDT) params.append('start', startDT);
        if (endDT) params.append('end', endDT);

        const url = apiUrl(`/api/alarm_log?${params.toString()}`);
        const response = await fetch(url, { 
          headers: { 'Cache-Control': 'no-cache' } 
        });
        
        if (!response.ok) {
          throw new Error('Error al cargar el registro de alarmas');
        }
        
        const result = await response.json();
        
        if (result.success) {
          this.rows = result.data || [];
          // Limpiar selecciones al cargar nuevos datos
          this.selectedRows.clear();
          this.selectAll = false;
          this.page = 1;
        } else {
          throw new Error(result.message || 'Error desconocido');
        }
      } catch (e) {
        console.error('Error cargando registro de alarmas:', e);
        this.error = e.message || 'Error al cargar el registro de alarmas';
      } finally {
        this.loading = false;
      }
    },
    resetFilters() {
      this.filters = {
        tag: '',
        status: '',
        start_date: '',
        end_date: '',
        start_time: '',
        end_time: ''
      };
      this.load();
    },

    exportExcel() {
      try {
        const params = new URLSearchParams();
        if (this.filters.tag) params.append('tag', this.filters.tag);
        if (this.filters.status) params.append('status', this.filters.status);
        const startDT = this.buildDateTime(this.filters.start_date, this.filters.start_time, false);
        const endDT = this.buildDateTime(this.filters.end_date, this.filters.end_time || (this.filters.start_time && !this.filters.end_date ? this.filters.start_time : ''), true);
        if (startDT) params.append('start', startDT);
        if (endDT) params.append('end', endDT);
        const url = `/api/alarm_history/export?${params.toString()}`;
        window.location.href = url;
      } catch (e) {
        console.error('Error iniciando descarga de Excel:', e);
      }
    }
  },
  async mounted(){
    await this.load();
    this._tm = setInterval(() => this.load(), 5000); // Actualizar cada 5 segundos
  },
  beforeUnmount(){ 
    if (this._tm) clearInterval(this._tm); 
  },
  template: `
    <div class="space-y-4">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div class="flex items-center gap-4">
          <h2 class="text-lg font-semibold text-gray-800">Histórico de Alarmas</h2>
          <div class="flex gap-2">
            <button 
              @click="removeSelected" 
              :disabled="selectedRows.size === 0"
              class="px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Eliminar seleccionados ({{ selectedRows.size }})
            </button>
            <button 
              @click="removeAll" 
              :disabled="loading || rows.length === 0"
              class="px-3 py-1.5 bg-red-800 text-white text-sm font-medium rounded-md hover:bg-red-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Eliminar todo
            </button>
            <button
              @click="exportExcel"
              class="px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
            >
              Descargar Reporte de alarmas
            </button>
          </div>
        </div>
        
        <!-- Filtros -->
        <div class="flex flex-wrap gap-2 items-end">
          <div class="flex-1 min-w-[120px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Tag</label>
            <input v-model="filters.tag" @change="load" type="text" placeholder="Filtrar por tag" 
                   class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
          </div>
          
          <div class="flex-1 min-w-[120px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Estado</label>
            <select v-model="filters.status" @change="load" 
                    class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
              <option value="">Todos</option>
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
          
          <div class="flex-1 min-w-[150px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Desde</label>
            <input v-model="filters.start_date" @change="load" type="date" 
                   class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
          </div>
          <div class="flex-1 min-w-[120px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Hora desde</label>
            <input v-model="filters.start_time" @change="load" type="time" 
                   class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
          </div>
          
          <div class="flex-1 min-w-[150px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
            <input v-model="filters.end_date" @change="load" type="date" 
                   class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
          </div>
          <div class="flex-1 min-w-[120px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Hora hasta</label>
            <input v-model="filters.end_time" @change="load" type="time" 
                   class="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500">
          </div>
          
          <button @click="resetFilters" 
                  class="px-3 py-1.5 bg-gray-200 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-300 transition-colors">
            Limpiar
          </button>
        </div>
      </div>
      
      <!-- Mensaje de carga/error -->
      <div v-if="loading" class="p-4 text-center text-gray-500">
        Cargando registros de alarma...
      </div>
      
      <div v-else-if="error" class="p-4 bg-red-50 text-red-700 rounded-md">
        {{ error }}
      </div>
      
      <!-- Tabla de registros -->
      <div v-else class="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="w-10 px-2 py-3 text-left">
                <input 
                  type="checkbox" 
                  :checked="selectAll && rows.length > 0"
                  @change="toggleSelectAll"
                  class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                >
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha/Hora</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tag</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-if="rows.length === 0">
              <td colspan="6" class="px-4 py-4 text-center text-sm text-gray-500">
                No se encontraron registros de alarma
              </td>
            </tr>
            <tr v-for="row in pagedRows" :key="row.ID" class="hover:bg-gray-50">
              <td class="w-10 px-2 py-3">
                <input 
                  type="checkbox" 
                  :checked="selectedRows.has(row.ID)"
                  @change="toggleRowSelection(row.ID)"
                  class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                >
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-sm font-mono text-gray-900">
                {{ formatDateTime(row.Timestamp) }}
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-sm font-mono text-gray-900">{{ row.Tag }}</td>
              <td class="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{{ row.Tipo || '-' }}</td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span :class="{
                  'px-2 py-1 text-xs font-medium rounded-full': true,
                  'bg-red-100 text-red-800': row.Estatus === 'Activo',
                  'bg-green-100 text-green-800': row.Estatus === 'Inactivo',
                  'bg-gray-100 text-gray-800': !row.Estatus
                }">
                  {{ row.Estatus || 'Desconocido' }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">{{ row.Descripcion || '-' }}</td>
            </tr>
          </tbody>
        </table>
        
        <!-- Paginación -->
        <div class="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-700 flex items-center justify-between">
          <div>
            Mostrando {{ total === 0 ? 0 : ((page - 1) * pageSize + 1) }}–{{ Math.min(page * pageSize, total) }} de {{ total }} registros
          </div>
          <div class="flex items-center gap-2">
            <label>Por página</label>
            <select class="border border-gray-300 rounded px-2 py-1" v-model.number="pageSize" @change="page = 1">
              <option :value="5">5</option>
              <option :value="10">10</option>
            </select>
            <button class="px-2 py-1 border rounded disabled:opacity-50" @click="page = Math.max(1, page - 1)" :disabled="page <= 1">Anterior</button>
            <span>Página {{ page }} / {{ totalPages }}</span>
            <button class="px-2 py-1 border rounded disabled:opacity-50" @click="page = Math.min(totalPages, page + 1)" :disabled="page >= totalPages">Siguiente</button>
          </div>
        </div>
      </div>
    </div>
  `,
};
const Reports = {
  setup() {
    const q = ref("");
    const status = ref("all");
    const startDate = ref(""); // YYYY-MM-DD
    const endDate = ref("");   // YYYY-MM-DD
    const startTime = ref(""); // HH:MM
    const endTime = ref("");   // HH:MM
    const items = ref([]);
    const loading = ref(false);
    const error = ref("");
    const page = ref(1);
    const pageSize = ref(10);

    const buildDateTime = (d, t, endOfDay=false) => {
      if (!d) return "";
      if (t) return `${d} ${t}:00`;
      return endOfDay ? `${d} 23:59:59` : `${d} 00:00:00`;
    };

    const fetchReports = async () => {
      loading.value = true;
      error.value = "";
      try {
        const params = new URLSearchParams();
        // Construir rango con fecha y hora (preferir 'start'/'end')
        const startDT = buildDateTime(startDate.value, startTime.value, false);
        const endDT = buildDateTime(endDate.value, endTime.value || (startTime.value && !endDate.value ? startTime.value : ''), true);
        if (startDT) params.append('start', startDT);
        if (endDT) params.append('end', endDT);
        const url = apiUrl(`/api/reports?${params.toString()}`);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        items.value = Array.isArray(data) ? data : [];
        page.value = 1;
      } catch (e) {
        error.value = `No se pudieron cargar los reportes: ${e.message}`;
      } finally {
        loading.value = false;
      }
    };

    const filtered = computed(() => {
      const s = q.value.trim().toLowerCase();
      return items.value.filter(r => {
        const text = `${r.id ?? ''} ${r.name ?? ''} ${r.date ?? ''}`.toLowerCase();
        const matchesText = !s || text.includes(s);
        const matchesStatus = status.value === 'all' || r.status === status.value;
        return matchesText && matchesStatus;
      });
    });

    const total = computed(() => filtered.value.length);
    const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));
    const paged = computed(() => {
      const p = Math.min(Math.max(1, page.value), totalPages.value);
      const startIdx = (p - 1) * pageSize.value;
      return filtered.value.slice(startIdx, startIdx + pageSize.value);
    });

    const reloading = computed(() => loading.value);
    const reload = () => { fetchReports(); };

    const exportExcelReports = () => {
      try {
        const params = new URLSearchParams();
        const startDT = buildDateTime(startDate.value, startTime.value, false);
        const endDT = buildDateTime(endDate.value, endTime.value || (startTime.value && !endDate.value ? startTime.value : ''), true);
        if (startDT) params.append('start', startDT);
        if (endDT) params.append('end', endDT);
        if (status.value && status.value !== 'all') params.append('status', status.value);
        if (q.value && q.value.trim()) params.append('q', q.value.trim());
        const url = `/api/reports/export?${params.toString()}`;
        window.location.href = url;
      } catch (e) {
        console.error('Error iniciando descarga de Excel de reports:', e);
      }
    };

    onMounted(() => { fetchReports(); });

    return { q, status, startDate, endDate, startTime, endTime, filtered, paged, total, page, pageSize, totalPages, reload, reloading, error, exportExcelReports };
  },
  template: `
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-lg font-semibold text-gray-800">Reportes</h3>
        <div class="flex gap-2">
          <button class="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60" @click="reload" :disabled="reloading">
            {{ reloading ? 'Actualizando…' : 'Actualizar' }}
          </button>
          <button class="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700" @click="exportExcelReports">
            Descargar Excel
          </button>
        </div>
      </div>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
      <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
        <input class="border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Buscar (id, nombre, fecha)" v-model="q" />
        <select class="border border-gray-300 rounded-lg px-3 py-2 text-sm" v-model="status">
          <option value="all">Todos</option>
          <option value="ok">OK</option>
          <option value="error">Error</option>
        </select>
        <input type="date" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" v-model="startDate" @change="reload" />
        <input type="time" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" v-model="startTime" @change="reload" />
        <input type="date" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" v-model="endDate" @change="reload" />
        <input type="time" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" v-model="endTime" @change="reload" />
      </div>
      <div class="overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="text-gray-600">
            <tr>
              <th class="text-left py-2 pr-3">ID</th>
              <th class="text-left py-2 pr-3">Nombre</th>
              <th class="text-left py-2 pr-3">Fecha</th>
              <th class="text-left py-2 pr-3">Estado</th>
              <th class="text-right py-2">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="reloading">
              <td colspan="5" class="py-3 text-gray-500">Cargando…</td>
            </tr>
            <tr v-else v-for="r in paged" :key="r.id" class="border-t">
              <td class="py-2 pr-3">{{ r.id ?? '-' }}</td>
              <td class="py-2 pr-3">{{ r.name ?? '-' }}</td>
              <td class="py-2 pr-3">{{ r.date ?? '-' }}</td>
              <td class="py-2 pr-3">
                <span class="inline-flex items-center gap-2 px-2 py-1 rounded-full text-xs font-semibold" :class="r.status === 'ok' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                  <span class="w-2 h-2 rounded-full" :class="r.status === 'ok' ? 'bg-green-600' : 'bg-red-600'"></span>
                  {{ r.status === 'ok' ? 'OK' : 'Error' }}
                </span>
              </td>
              <td class="py-2 text-right">{{ (r.value ?? 0).toFixed ? r.value.toFixed(3) : '-' }}</td>
            </tr>
            <tr v-if="filtered.length === 0">
              <td colspan="5" class="py-3 text-gray-500">Sin resultados</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex items-center justify-between gap-3 text-sm text-gray-700">
        <div>
          Mostrando {{ filtered.length === 0 ? 0 : ((page - 1) * pageSize + 1) }}–{{ Math.min(page * pageSize, filtered.length) }} de {{ filtered.length }}
        </div>
        <div class="flex items-center gap-2">
          <label>Por página</label>
          <select class="border border-gray-300 rounded px-2 py-1" v-model.number="pageSize" @change="page = 1">
            <option :value="5">5</option>
            <option :value="10">10</option>
          </select>
          <button class="px-2 py-1 border rounded disabled:opacity-50" @click="page = Math.max(1, page - 1)" :disabled="page <= 1">Anterior</button>
          <span>Página {{ page }} / {{ totalPages }}</span>
          <button class="px-2 py-1 border rounded disabled:opacity-50" @click="page = Math.min(totalPages, page + 1)" :disabled="page >= totalPages">Siguiente</button>
        </div>
      </div>
    </div>
  `,
};

// Nueva vista: formulario para insertar/actualizar un dato en la DB
const UpdateValue = {
  setup() {
    const nombre = ref("");
    const valor = ref("");
    const sending = ref(false);
    const message = ref("");
    const error = ref("");

    const submit = async () => {
      message.value = "";
      error.value = "";
      sending.value = true;
      try {
        const res = await fetch(apiUrl('/api/update'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: nombre.value, valor: valor.value })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }
        message.value = 'Actualizado correctamente';
        nombre.value = '';
        valor.value = '';
      } catch (e) {
        error.value = `Error: ${e.message}`;
      } finally {
        sending.value = false;
      }
    };

    return { nombre, valor, sending, message, error, submit };
  },
  template: `
    <div class="space-y-4">
      <h3 class="text-lg font-semibold text-gray-800">Actualizar/Insertar dato</h3>
      <p class="text-sm text-gray-500">Inserta un registro en la tabla <code>registros</code> con <code>nombre</code> y <code>valor</code>.</p>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input class="border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Nombre (ej. Presión diferencial)" v-model="nombre" />
        <input class="border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Valor numérico" v-model="valor" type="number" step="any" />
        <button class="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60" :disabled="sending || !nombre" @click="submit">
          {{ sending ? 'Enviando…' : 'Guardar' }}
        </button>
      </div>
      <p v-if="message" class="text-sm text-green-700">{{ message }}</p>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
    </div>
  `,
};

// Vista PID
const PIDView = {
  data(){
    return {
      loading: false,
      error: '',
      okmsg: '',
      form: {
        id: 'default',
        pv_tag: 'Presion_Casing', // PV fijo
        ao_tag: 'AO-01',
        set_point: 0,
        kp: 1,
        ki: 0,
        kd: 0,
        sample_time: 1,
        // Nuevos parámetros del ciclo de sierra
        delta_p: null,
        p_ref: null,
        ao01_max: 100,
        enable_auto: false,
        source_delta_p: 'manual', // manual | calc (disabled) | ai (disabled)
        source_p_ref: 'manual',   // manual | calc (disabled) | ai (disabled)
      },
      calc: {
        delta_p: { a: null, b: null, c: null },
        p_ref: { a: null, b: null, c: null },
      },
      ai: {
        delta_p: { note: '' },
        p_ref: { note: '' },
      },
      metrics: { output: null, p: null, i: null, d: null, error: null, pv: null, timestamp: null },
      _tm: null,
    };
  },
  methods: {
    persist(){
      try {
        localStorage.setItem('pid_form_default', JSON.stringify({ form: this.form, calc: this.calc, ai: this.ai }));
      } catch (_) {}
    },
    loadPersisted(){
      try {
        const raw = localStorage.getItem('pid_form_default');
        if (raw) {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object') {
            const f = obj.form && typeof obj.form === 'object' ? obj.form : obj;
            this.form = {
              id: f.id ?? this.form.id,
              pv_tag: f.pv_tag ?? this.form.pv_tag,
              ao_tag: f.ao_tag ?? this.form.ao_tag,
              set_point: typeof f.set_point === 'number' ? f.set_point : parseFloat(f.set_point) || this.form.set_point,
              kp: typeof f.kp === 'number' ? f.kp : parseFloat(f.kp) || this.form.kp,
              ki: typeof f.ki === 'number' ? f.ki : parseFloat(f.ki) || this.form.ki,
              kd: typeof f.kd === 'number' ? f.kd : parseFloat(f.kd) || this.form.kd,
              sample_time: typeof f.sample_time === 'number' ? f.sample_time : parseFloat(f.sample_time) || this.form.sample_time,
              delta_p: f.delta_p != null ? Number(f.delta_p) : this.form.delta_p,
              p_ref: f.p_ref != null ? Number(f.p_ref) : this.form.p_ref,
              ao01_max: f.ao01_max != null ? Number(f.ao01_max) : this.form.ao01_max,
              enable_auto: !!f.enable_auto,
              source_delta_p: f.source_delta_p || this.form.source_delta_p,
              source_p_ref: f.source_p_ref || this.form.source_p_ref,
            };
            if (obj.calc && typeof obj.calc === 'object') {
              this.calc = {
                delta_p: { ...this.calc.delta_p, ...(obj.calc.delta_p || {}) },
                p_ref: { ...this.calc.p_ref, ...(obj.calc.p_ref || {}) },
              };
            }
            if (obj.ai && typeof obj.ai === 'object') {
              this.ai = {
                delta_p: { ...this.ai.delta_p, ...(obj.ai.delta_p || {}) },
                p_ref: { ...this.ai.p_ref, ...(obj.ai.p_ref || {}) },
              };
            }
          }
        }
      } catch (_) {}
    },
    reflectAO(val){
      try{
        const mode = String(window.modoControl||'').toUpperCase();
        if (mode === 'MANUAL') return; // no sobreescribir la vista en modo manual
        const el = document.getElementById('ao01Value');
        const num = Number(val);
        if (el && Number.isFinite(num)){
          const pct = Math.max(0, Math.min(100, num));
          el.textContent = pct.toFixed(1) + ' %';
        }
      }catch(_){ }
    },
    async initPid(){
      try{
        this.loading = true; this.error=''; this.okmsg='';
        const payload = { ...this.form };
        // En esta fase solo se permite 'manual'; otras fuentes están deshabilitadas (UI)
        payload.delta_p = this.form.delta_p != null ? Number(this.form.delta_p) : undefined;
        payload.p_ref = this.form.p_ref != null ? Number(this.form.p_ref) : undefined;
        payload.ao01_max = this.form.ao01_max != null ? Number(this.form.ao01_max) : undefined;
        const r = await fetch(apiUrl('/api/pid/init'), {
          method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)
        });
        const j = await r.json();
        if(!j.success) throw new Error(j.message || 'No se pudo inicializar');
        this.okmsg = 'PID inicializado';
      }catch(e){ this.error = e.message; }
      finally{ this.loading=false; }
    },
    async updatePid(){
      try{
        this.loading = true; this.error=''; this.okmsg='';
        const r = await fetch(apiUrl('/api/pid/update'), {
          method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(this.form)
        });
        const j = await r.json();
        if(!j.success) throw new Error(j.message || 'No se pudo actualizar');
        this.okmsg = 'Parámetros actualizados';
      }catch(e){ this.error = e.message; }
    },
    async setAutoMode(){
      try{
        this.loading = true; this.error=''; this.okmsg='';
        const r = await fetch(apiUrl('/api/mode'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'AUTOMATIC', unlock: true })
        });
        const j = await r.json().catch(()=>({}));
        if (!r.ok || !j.success){
          throw new Error(j.message || 'No se pudo activar modo automático');
        }
        window.modoControl = 'AUTOMATIC';
        this.okmsg = 'Modo automático activado';
      }catch(e){
        this.error = e.message;
      }finally{
        this.loading = false;
      }
    },
    async step(){
      try{
        const u = new URLSearchParams({ id: this.form.id });
        const r = await fetch(apiUrl(`/api/pid/step?${u.toString()}`));
        const j = await r.json();
        if(!j.success) throw new Error(j.message || 'PID step error');
        this.metrics = {
          output: j.output,
          p: j.p,
          i: j.i,
          d: j.d,
          error: j.error,
          pv: j.pv,
          timestamp: j.timestamp
        };
        this.reflectAO(this.metrics.output);
      }catch(e){ this.error = e.message; }
    }
  },
  watch: {
    form: {
      handler(){ this.persist(); },
      deep: true
    }
  },
  mounted(){
    this.loadPersisted();
    this._tm = setInterval(() => this.step(), 1000);
  },
  beforeUnmount(){ if(this._tm) clearInterval(this._tm); },
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-800">Control PID</h2>
        <div class="flex gap-2">
          <button @click="initPid" class="px-3 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700" :disabled="loading">Inicializar</button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="p-3 border rounded bg-white">
          <div class="grid grid-cols-1 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">PV Tag</label>
              <input class="w-full px-3 py-2 border rounded-md text-sm bg-gray-50" :value="form.pv_tag" disabled />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">AO Tag (salida)</label>
              <input v-model="form.ao_tag" class="w-full px-3 py-2 border rounded-md text-sm" placeholder="AO-01" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Tiempo (s)</label>
              <input type="number" step="any" v-model.number="form.sample_time" class="w-full px-3 py-2 border rounded-md text-sm" />
            </div>
            <div class="hidden">
              <label class="block text-sm font-medium text-gray-700 mb-1">Set Point</label>
              <input type="number" step="any" v-model.number="form.set_point" class="w-full px-3 py-2 border rounded-md text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Kp</label>
              <input type="number" step="any" v-model.number="form.kp" class="w-full px-3 py-2 border rounded-md text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Ki</label>
              <input type="number" step="any" v-model.number="form.ki" class="w-full px-3 py-2 border rounded-md text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Kd</label>
              <input type="number" step="any" v-model.number="form.kd" class="w-full px-3 py-2 border rounded-md text-sm" />
            </div>
          </div>
        </div>

        <!-- Parámetros Ciclo de Sierra -->
        <div class="p-3 border rounded bg-white">
          <div class="text-sm font-semibold text-gray-800 mb-2">Ciclo de sierra (P_casing)</div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs text-gray-600 mb-1">Delta_P</label>
              <input
                type="number"
                step="any"
                v-model.number="form.delta_p"
                class="w-full px-3 py-2 border rounded-md text-sm"
                placeholder="e.g. 5"
                :disabled="form.source_delta_p !== 'manual'"
              />
              <div class="flex items-center gap-2 mt-1 text-xs text-gray-500">
                <label><input type="radio" value="manual" v-model="form.source_delta_p"> Manual</label>
                <label><input type="radio" value="calc" v-model="form.source_delta_p"> Calculado</label>
                <label><input type="radio" value="ai" v-model="form.source_delta_p"> IA</label>
              </div>
            </div>
            <div>
              <label class="block text-xs text-gray-600 mb-1">P_ref</label>
              <input
                type="number"
                step="any"
                v-model.number="form.p_ref"
                class="w-full px-3 py-2 border rounded-md text-sm"
                placeholder="e.g. 50"
                :disabled="form.source_p_ref !== 'manual'"
              />
              <div class="flex items-center gap-2 mt-1 text-xs text-gray-500">
                <label><input type="radio" value="manual" v-model="form.source_p_ref"> Manual</label>
                <label><input type="radio" value="calc" v-model="form.source_p_ref"> Calculado</label>
                <label><input type="radio" value="ai" v-model="form.source_p_ref"> IA</label>
              </div>
            </div>
            <div>
              <label class="block text-xs text-gray-600 mb-1">AO_01_max (%)</label>
              <input type="number" step="any" min="0" max="100" v-model.number="form.ao01_max" class="w-full px-3 py-2 border rounded-md text-sm" placeholder="100" />
            </div>
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-3">
            <div class="flex items-center gap-2">
              <input id="enauto" type="checkbox" v-model="form.enable_auto" class="h-4 w-4" />
              <label for="enauto" class="text-sm text-gray-700">Inicializar en modo Automático (requiere Delta_P, P_ref y AO_01_max)</label>
            </div>
            <button
              type="button"
              @click="setAutoMode"
              class="px-3 py-2 bg-emerald-600 text-white rounded-md text-xs hover:bg-emerald-700"
              :disabled="loading"
            >
              Activar modo automático
            </button>
          </div>
        </div>

        <!-- Panel dinámico (Calculado / IA) -->
        <div class="p-3 border rounded bg-white">
          <div class="text-xs text-gray-500 mb-2">Calculado</div>

          <div v-if="form.source_delta_p === 'manual' && form.source_p_ref === 'manual'" class="text-xs text-gray-500">
            Selecciona <b>Calculado</b> o <b>IA</b> en Delta_P o P_ref para ver el formulario.
          </div>

          <div v-if="form.source_delta_p === 'calc'" class="mb-4">
            <div class="text-sm font-semibold text-gray-800 mb-2">Delta_P (Calculado)</div>
            <div class="grid grid-cols-1 gap-2">
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.delta_p.a" placeholder="Dato A (placeholder)" />
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.delta_p.b" placeholder="Dato B (placeholder)" />
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.delta_p.c" placeholder="Dato C (placeholder)" />
            </div>
            <div class="text-xs text-gray-500 mt-2">Aquí irá el cálculo cuando me pases la fórmula.</div>
          </div>

          <div v-if="form.source_p_ref === 'calc'" class="mb-4">
            <div class="text-sm font-semibold text-gray-800 mb-2">P_ref (Calculado)</div>
            <div class="grid grid-cols-1 gap-2">
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.p_ref.a" placeholder="Dato A (placeholder)" />
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.p_ref.b" placeholder="Dato B (placeholder)" />
              <input class="w-full px-3 py-2 border rounded-md text-sm" v-model="calc.p_ref.c" placeholder="Dato C (placeholder)" />
            </div>
            <div class="text-xs text-gray-500 mt-2">Aquí irá el cálculo cuando me pases la fórmula.</div>
          </div>

          <div v-if="form.source_delta_p === 'ai' || form.source_p_ref === 'ai'" class="mb-2">
            <div class="text-sm font-semibold text-gray-800 mb-2">IA</div>
            <div class="text-xs text-gray-500">Placeholder. Cuando definamos el flujo de IA, conectamos inputs/resultado.</div>
          </div>
        </div>
      </div>

      <div v-if="error" class="p-3 bg-red-50 text-red-700 rounded">{{ error }}</div>
      <div v-if="okmsg" class="p-3 bg-green-50 text-green-700 rounded">{{ okmsg }}</div>

      <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
        <div class="p-3 bg-white border rounded">
          <div class="text-xs text-gray-500">Señal de Control (Potencia)</div>
          <div class="text-xl font-mono">{{ metrics.output?.toFixed ? metrics.output.toFixed(2) : metrics.output ?? '-' }} %</div>
        </div>
        <div class="p-3 bg-white border rounded">
          <div class="text-xs text-gray-500">Término Proporcional (P)</div>
          <div class="text-xl font-mono">{{ metrics.p?.toFixed ? metrics.p.toFixed(3) : metrics.p ?? '-' }}</div>
        </div>
        <div class="p-3 bg-white border rounded">
          <div class="text-xs text-gray-500">Término Integral (I)</div>
          <div class="text-xl font-mono">{{ metrics.i?.toFixed ? metrics.i.toFixed(3) : metrics.i ?? '-' }}</div>
        </div>
        <div class="p-3 bg-white border rounded">
          <div class="text-xs text-gray-500">Término Derivativo (D)</div>
          <div class="text-xl font-mono">{{ metrics.d?.toFixed ? metrics.d.toFixed(3) : metrics.d ?? '-' }}</div>
        </div>
        <div class="p-3 bg-white border rounded">
          <div class="text-xs text-gray-500">Error Actual</div>
          <div class="text-xl font-mono">{{ metrics.error?.toFixed ? metrics.error.toFixed(3) : metrics.error ?? '-' }}</div>
        </div>
      </div>

      <div class="text-xs text-gray-500">PV: {{ metrics.pv ?? '-' }} | Actualizado: {{ metrics.timestamp ?? '-' }}</div>
    </div>
  `,
};

// Nueva vista: Tendencia del Ciclo de Sierra
const SierraTrend = {
  data(){
    return { points: [], maxPoints: 120, err: '', chart: null, _last: { ao:null, pv:null, sp:null, pref:null, dpp:null, pid:null, user:null }, showPID: true, showUSER: true };
  },
  computed: {
    latestRows(){
      return [...this.points].sort((a,b)=>b.t - a.t).slice(0, 8);
    }
  },
  methods: {
    buildSeries(){
      const t = this.points.map(p=>new Date(p.t));
      const pv = this.points.map(p=>p.pv);
      const sp = this.points.map(p=>p.sp);
      const ao = this.points.map(p=>p.ao);
      const pid = this.points.map(p=>p.ao_pid);
      const user = this.points.map(p=>p.ao_user);
      return { t, pv, sp, ao, pid, user };
    },
    ensureChart(){
      try{
        if (!this.chart){
          const host = this.$refs.chartHost;
          if (!host || !window.echarts) return;
          this.chart = window.echarts.init(host);
          this.chart.setOption({
            grid: { left: 52, right: 56, top: 24, bottom: 30 },
            tooltip: { trigger: 'axis' },
            legend: { data: ['PV','SP','AO-01','AO_01_PID','AO_01_usuario'] },
            xAxis: { type: 'time' },
            yAxis: [
              { type: 'value', name: 'Presión', min: 0, max: 120 },
              { type: 'value', name: 'Válvula (%)', min: 0, max: 100, position: 'right' },
            ],
            series: [
              { name:'PV', type:'line', showSymbol:false, data: [], yAxisIndex: 0 },
              { name:'SP', type:'line', showSymbol:false, data: [], yAxisIndex: 0 },
              { name:'AO-01', type:'line', showSymbol:false, data: [], yAxisIndex: 1 },
              { name:'AO_01_PID', type:'line', showSymbol:false, data: [], yAxisIndex: 1 },
              { name:'AO_01_usuario', type:'line', showSymbol:false, data: [], yAxisIndex: 1 },
            ]
          });
        }
      }catch(_){ }
    },
    updateChart(){
      try{
        if (!this.chart) return;
        const { t, pv, sp, ao, pid, user } = this.buildSeries();
        const toPairs = (ts, arr)=> ts.map((tt,i)=>{
          const v = arr[i];
          return [tt, (v == null || !Number.isFinite(v)) ? null : v];
        });
        const last = this.points && this.points.length ? this.points[this.points.length - 1] : null;
        const pref = last && Number.isFinite(last.pref) ? last.pref : null;
        const dpp  = last && Number.isFinite(last.dpp) ? last.dpp : null;
        const aoMax = last && Number.isFinite(last.ao_max) ? last.ao_max : null;
        const spHigh = (pref != null && dpp != null) ? (pref + dpp) : null;
        const spLow  = (pref != null && dpp != null) ? (pref - dpp) : null;
        const markLinePressure = {
          symbol: ['none','none'],
          silent: true,
          lineStyle: { type: 'dashed', width: 1 },
          label: { show: true, formatter: ({ data }) => data && data.name ? data.name : '' },
          data: [
            ...(pref != null ? [{ yAxis: pref, name: 'P_ref' }] : []),
            ...(spHigh != null ? [{ yAxis: spHigh, name: 'P_ref + ΔP' }] : []),
            ...(spLow != null ? [{ yAxis: spLow, name: 'P_ref - ΔP' }] : []),
          ]
        };
        const markLineAO = {
          symbol: ['none','none'],
          silent: true,
          lineStyle: { type: 'dashed', width: 1 },
          label: { show: true, formatter: ({ data }) => data && data.name ? data.name : '' },
          data: [
            ...(aoMax != null ? [{ yAxis: aoMax, name: 'AO_01_max' }] : []),
          ]
        };
        this.chart.setOption({
          series: [
            { name:'PV', data: toPairs(t,pv), markLine: markLinePressure },
            { name:'SP', data: toPairs(t,sp) },
            { name:'AO-01', data: toPairs(t,ao), markLine: markLineAO },
            { name:'AO_01_PID', data: this.showPID ? toPairs(t,pid) : [] },
            { name:'AO_01_usuario', data: this.showUSER ? toPairs(t,user) : [] },
          ]
        });
      }catch(_){ }
    },
    async poll(){
      try{
        const r = await fetch(apiUrl('/api/latest'));
        const j = await r.json();
        if (!Array.isArray(j)) return;
        const by = Object.fromEntries(j.map(o=>[o.nombre, o]));
        const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));
        const now = Date.now();
        let pv = num(by['Presion_Casing']?.valor);
        let sp = num(by['SP']?.valor);
        let pref = num(by['P_ref']?.valor);
        let dpp = num(by['Delta_P']?.valor);
        // Detectar AO dinámicamente (puede variar el nombre del tag)
        let ao = num(by['AO-01']?.valor);
        if (!Number.isFinite(ao)) {
          const KEYS = ['AO-01','AO_01','AO01','Señal de Control (Potencia)','Señal de Control','Potencia','Control_Signal','AO01_PCT'];
          const found = KEYS.find(k => Object.prototype.hasOwnProperty.call(by, k));
          if (found) ao = num(by[found]?.valor);
        }
        // Lectura de espejos para diagnóstico
        let ao_pid = num(by['AO_01_PID']?.valor);
        let ao_user = num(by['AO_01_usuario']?.valor);
        // Hold-last para valores faltantes o NaN
        if (!Number.isFinite(pv)) pv = this._last.pv;
        if (!Number.isFinite(sp)) sp = this._last.sp;
        if (!Number.isFinite(pref)) pref = this._last.pref;
        if (!Number.isFinite(dpp)) dpp = this._last.dpp;
        if (!Number.isFinite(ao)) ao = this._last.ao;
        if (!Number.isFinite(ao_pid)) ao_pid = this._last.pid;
        if (!Number.isFinite(ao_user)) ao_user = this._last.user;
        const row = {
          t: now,
          pv: Number.isFinite(pv) ? pv : null,
          sp: Number.isFinite(sp) ? sp : null,
          pref: Number.isFinite(pref) ? pref : null,
          dpp: Number.isFinite(dpp) ? dpp : null,
          ao: Number.isFinite(ao) ? ao : null,
          ao_pid: Number.isFinite(ao_pid) ? ao_pid : null,
          ao_user: Number.isFinite(ao_user) ? ao_user : null,
          ao_max: (Number.isFinite(num(by['AO-01_max']?.valor)) ? num(by['AO-01_max']?.valor) : (Number.isFinite(num(by['AO_01_max']?.valor)) ? num(by['AO_01_max']?.valor) : null)),
          subida: (by['Periodo_Subida']?.valor != null && by['Periodo_Subida']?.valor !== '') ? Number(by['Periodo_Subida']?.valor) : null,
        };
        // Actualizar últimos valores conocidos
        if (Number.isFinite(row.pv)) this._last.pv = row.pv;
        if (Number.isFinite(row.sp)) this._last.sp = row.sp;
        if (Number.isFinite(row.pref)) this._last.pref = row.pref;
        if (Number.isFinite(row.dpp)) this._last.dpp = row.dpp;
        if (Number.isFinite(row.ao)) this._last.ao = row.ao;
        if (Number.isFinite(row.ao_pid)) this._last.pid = row.ao_pid;
        if (Number.isFinite(row.ao_user)) this._last.user = row.ao_user;
        this.points.push(row);
        if (this.points.length > this.maxPoints) this.points.shift();
        this.updateChart();
      }catch(e){ this.err = String(e); }
    }
  },
  mounted(){
    this.$nextTick(()=>{ this.ensureChart(); });
    this._tm = setInterval(()=>this.poll(), 1000);
    window.addEventListener('resize', ()=>{ try{ this.chart && this.chart.resize(); }catch(_){} });
  },
  beforeUnmount(){ if(this._tm) clearInterval(this._tm); },
  template: `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-800">Tendencia: Ciclo de Sierra</h2>
        <div class="text-xs text-gray-500">Muestra últimos {{ maxPoints }} s</div>
      </div>
      <div class="flex items-center gap-4 text-sm text-gray-700">
        <label class="inline-flex items-center gap-1"><input type="checkbox" v-model="showPID" /> Mostrar AO_01_PID</label>
        <label class="inline-flex items-center gap-1"><input type="checkbox" v-model="showUSER" /> Mostrar AO_01_usuario</label>
      </div>
      <div class="p-3 bg-white border rounded">
        <div ref="chartHost" style="width:100%;height:280px;"></div>
      </div>
      <div class="p-3 bg-white border rounded overflow-auto">
        <table class="min-w-full text-xs">
          <thead class="text-gray-600">
            <tr>
              <th class="px-2 py-1 text-left">t</th>
              <th class="px-2 py-1 text-right">PV</th>
              <th class="px-2 py-1 text-right">SP</th>
              <th class="px-2 py-1 text-right">P_ref</th>
              <th class="px-2 py-1 text-right">Delta_P</th>
              <th class="px-2 py-1 text-right">AO-01</th>
              <th class="px-2 py-1 text-right">AO_01_PID</th>
              <th class="px-2 py-1 text-right">AO_01_usuario</th>
              <th class="px-2 py-1 text-right">AO_01_max</th>
              <th class="px-2 py-1 text-right">Periodo_Subida</th>
              <th class="px-2 py-1 text-right">Periodo_Bajada</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in latestRows" :key="p.t">
              <td class="px-2 py-1">{{ new Date(p.t).toLocaleTimeString() }}</td>
              <td class="px-2 py-1 text-right">{{ p.pv ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.sp ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.pref ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.dpp ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.ao ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.ao_pid ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.ao_user ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.ao_max ?? '-' }}</td>
              <td class="px-2 py-1 text-right">{{ p.subida === 1 ? 'Subida' : (p.subida === 0 ? 'Bajada' : '-') }}</td>
              <td class="px-2 py-1 text-right">{{ p.subida === 0 ? '1' : (p.subida === 1 ? '0' : '-') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
};

// Vista de Cálculos de Pozos
const CalculosView = {
  data() {
    return {
      activeTab: 'conversor',
      // Datos del formulario
      apiAgua: '',
      apiCrudo: '',
      apiGas: '',
      pwResultado: null,
      poResultado: null,
      pgResultado: null,
      // Densidades convertidas (almacenamiento temporal)
      densidadesConvertidas: {},
      // Parámetros de yacimiento
      kw: '',
      ko: '',
      kr: '', // Relation kw/ko (INPUT MANUAL)
      uo: '',
      uw: '',
      pew: '',
      peo: '',
      psw: '',
      pso: '',
      // Propiedades de mezcla
      fw: '',
      fo: '',
      fg: '0.05',
      pw: '',
      po: '',
      pg: '',
      // Presiones
      hNivel: '',
      pFricc: '',
      tipoCalculo: 'A', // A: Pwf, B: Pcsg
      pCsg: '',
      pWfMed: '',
      pCsg: '',
      pWfMed: '',
      // Calculadora opcional
      qo_input: '',
      qw_input: '',
      // Resultados finales
      resultados: {},
      // Notificaciones
      notification: { show: false, message: '', type: 'success' }
    };
  },
  methods: {
    showNotif(msg, type = 'success') {
      this.notification = { show: true, message: msg, type };
      setTimeout(() => { this.notification.show = false; }, 3000);
    },
    
    showTab(tabName) {
      this.activeTab = tabName;
    },
    
    api_a_lbft3(api) {
      if (!api || api <= 0) return 0;
      return (141.5 / (parseFloat(api) + 131.5)) * 62.4;
    },
    
    convertirAPI() {
      if (!this.apiAgua && !this.apiCrudo && !this.apiGas) {
        this.showNotif("Ingrese al menos un valor API", "error");
        return;
      }
      
      const pw = this.api_a_lbft3(this.apiAgua || 10);
      const po = this.api_a_lbft3(this.apiCrudo || 30);
      // Para gas, asumimos entrada directa o SG (NO usamos fórmula API). 
      // Si el usuario pone 0.1, quiere 0.1.
      const pg = parseFloat(this.apiGas || 0);
      
      this.pwResultado = pw.toFixed(2);
      this.poResultado = po.toFixed(2);
      // Mantener exactitud para números pequeños
      this.pgResultado = pg;
      
      this.densidadesConvertidas = { pw, po, pg };
      this.showNotif("Conversión completada correctamente");
    },
    
    valoresTipicosAPI() {
      this.apiAgua = '10';
      this.apiCrudo = '30';
      this.apiGas = '0.1';
      this.convertirAPI();
    },
    
    transferirDensidades() {
      if (Object.keys(this.densidadesConvertidas).length === 0) {
        this.showNotif("Primero realice la conversión de API", "error");
        return;
      }
      this.pw = parseFloat(this.pwResultado || 0).toFixed(2);
      this.po = parseFloat(this.poResultado || 0).toFixed(2);
      this.pg = parseFloat(this.pgResultado || 0).toFixed(2);
      this.showTab('mezcla');
      this.showNotif("Densidades transferidas a Propiedades de Mezcla");
    },
    
    calcularFraccionesDesdeCaudales() {
      try {
        const qo = parseFloat(this.qo_input);
        const qw = parseFloat(this.qw_input);

        if (isNaN(qo) || isNaN(qw)) {
          throw new Error("Debe ingresar ambos caudales (qo y qw).");
        }
        if (qo < 0 || qw < 0) {
           throw new Error("Los caudales no pueden ser negativos.");
        }

        const total = qo + qw;
        if (total === 0) {
          throw new Error("El caudal total no puede ser cero.");
        }

        const fo = qo / total;
        const fw = qw / total;

        this.fo = fo.toFixed(4);
        this.fw = fw.toFixed(4);
        
        // Guardar estimado de qw/qo en resultados si se desea
        this.resultados = { 
           ...this.resultados,
           qw_qo: (qo > 0 ? qw/qo : 0) 
        };

        this.showNotif(`Fracciones calculadas: Fo=${this.fo}, Fw=${this.fw}`);
      } catch (error) {
        this.showNotif(error.message, "error");
      }
    },
    
    calcularFases() {
      try {
        const kw = parseFloat(this.kw);
        const ko = parseFloat(this.ko);
        const uo = parseFloat(this.uo);
        const uw = parseFloat(this.uw);
        const pew = parseFloat(this.pew);
        const peo = parseFloat(this.peo);
        const psw = parseFloat(this.psw);
        const pso = parseFloat(this.pso);
        
        if ([uo, uw, pew, peo, psw, pso].some(isNaN)) {
             throw new Error("Por favor complete todos los campos de Viscosidades y Presiones.");
        }
        
        let ratio_k = 0;

        // Lógica para Kw/Ko vs Kr manual
        if (!isNaN(kw) && !isNaN(ko)) {
           if (ko === 0) throw new Error("La permeabilidad del crudo (ko) no puede ser 0.");
           ratio_k = kw / ko;
        } else if (!isNaN(parseFloat(this.kr))) {
           // Usar Kr directo si no hay kw/ko
           ratio_k = parseFloat(this.kr);
        } else {
           throw new Error("Debe ingresar Permeabilidades (kw y ko) O la relación directa kr.");
        }
        
        if (uw === 0 || peo === 0 || pew === 0) {
          throw new Error('División por cero detectada: uw, peo y pew deben ser > 0');
        }
        
        const r_movilidades = ratio_k * (uo / uw);
        const r_presiones = pew / peo;
        const numer_f = (1 - (psw / pew));
        const denom_f = (1 - (pso / peo));
        
        // Evitar división por cero en factor f
        if (Math.abs(denom_f) < 0.0001) throw new Error("Posible división por cero en el cálculo del Factor F (Pso/Peo ≈ 1)");

        const factor_f = numer_f / denom_f;
        const qw_qo = r_movilidades * r_presiones * factor_f;
        const bsw_fraccion = qw_qo / (1 + qw_qo);
        
        this.resultados = {
          ...this.resultados,
          r_movilidades,
          factor_f,
          qw_qo,
          bsw_fraccion,
          fw: bsw_fraccion,
          fo: 1 - bsw_fraccion
        };
        
        // Actualizar inputs visibles para que el usuario pueda verlos/editarlos si lo desea
        this.fw = bsw_fraccion.toFixed(4);
        this.fo = (1 - bsw_fraccion).toFixed(4);
        
        this.showNotif("Fases calculadas. Puede ver los detalles en 'Resultados'.");
      } catch (error) {
        this.showNotif(error.message, "error");
      }
    },
    
    calcularGradiente() {
      try {
        // Usar los valores de los inputs (que pueden haber sido editados manualmente)
        // O usar los calculados si no se han tocado.
        const fw_in = parseFloat(this.fw);
        const fo_in = parseFloat(this.fo);
        const fg_in = parseFloat(this.fg) || 0;
        
        // Obtener densidades
        const pw = parseFloat(this.pw);
        const po = parseFloat(this.po);
        const pg = parseFloat(this.pg);

        if ([pw, po, pg].some(isNaN)) throw new Error("Verifique las densidades en esta pestaña.");

        if (isNaN(fw_in) || isNaN(fo_in)) {
           throw new Error("Defina las fracciones fw y fo (ya sea calculando fases o manualmente)."); 
        }

        const suma_f = fw_in + fo_in + fg_in;
        // Normalización (importante si entra manualmente y no suman 1)
        const fw_norm = fw_in / suma_f;
        const fo_norm = fo_in / suma_f;
        const fg_norm = fg_in / suma_f;
        
        const term_w = fw_norm * pw;
        const term_o = fo_norm * po;
        const term_g = fg_norm * pg;
        const densidad_mezcla = term_w + term_o + term_g;
        
        const gradiente = densidad_mezcla / 144;
        
        this.resultados = {
          ...this.resultados,
          gradiente,
          fw_norm,
          fo_norm,
          fg_norm,
          densidad_mezcla,
          term_w,
          term_o, 
          term_g
        };
        this.showNotif("Gradiente calculado correctamente.");
      } catch (error) {
        this.showNotif(error.message, "error");
      }
    },
    
    calcularPresion() {
      try {
        if (this.resultados.gradiente === undefined) {
           this.showNotif("Primero debe calcular el gradiente (Pestaña 2)", "error");
           return;
        }
        const h_nivel = parseFloat(this.hNivel);
        const p_fricc = parseFloat(this.pFricc);
        
        if (isNaN(h_nivel) || isNaN(p_fricc)) throw new Error("Verifique altura y fricción.");

        const gradiente = this.resultados.gradiente;
        let resultado, label;
        
        if (this.tipoCalculo === 'A') {
          const p_csg = parseFloat(this.pCsg);
           if (isNaN(p_csg)) throw new Error("Ingrese Pcsg.");
          resultado = p_csg + (gradiente * h_nivel) - p_fricc;
          label = 'Pwf';
        } else {
          const p_wf_med = parseFloat(this.pWfMed);
          if (isNaN(p_wf_med)) throw new Error("Ingrese Pwf medida.");
          resultado = p_wf_med - (gradiente * h_nivel) + p_fricc;
          label = 'Pcsg';
        }
        
        this.resultados = {
          ...this.resultados,
          presion_final: resultado,
          tipo_presion: label
        };
        this.showNotif("Cálculo final completado. Vea la pestaña Resultados.");
        this.showTab('resultados');
      } catch (error) {
        this.showNotif(error.message, "error");
      }
    },
    
    limpiarResultados() {
      this.resultados = {};
      this.showNotif("Resultados limpiados");
    },
    
    async guardarBD() {
        try {
            // Recopilar todos los datos
            const dataToSave = {
                // Inputs
                apiAgua: this.apiAgua,
                apiCrudo: this.apiCrudo,
                apiGas: this.apiGas,
                kw: this.kw,
                ko: this.ko,
                kr: this.kr, // Guardar kr también
                uo: this.uo,
                uw: this.uw,
                pew: this.pew,
                peo: this.peo,
                psw: this.psw,
                pso: this.pso,
                fg: this.fg,
                pw: this.pw,
                po: this.po,
                pg: this.pg,
                hNivel: this.hNivel,
                pFricc: this.pFricc,
                tipoCalculo: this.tipoCalculo,
                pCsg: this.pCsg,
                pWfMed: this.pWfMed,
                // Inputs manuales de fracciones a guardar
                calc_fw_input: this.fw,
                calc_fo_input: this.fo,
                calc_fg_input: this.fg,
                // Resultados clave (aplanados)
                res_r_movilidades: this.resultados.r_movilidades,
                res_qw_qo: this.resultados.qw_qo,
                res_bsw: this.resultados.bsw_fraccion,
                res_gradiente: this.resultados.gradiente,
                res_presion_final: this.resultados.presion_final
            };

            const response = await fetch('/api/save_calculos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSave)
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                this.showNotif('Datos guardados exitosamente en BD SIOP');
            } else {
                throw new Error(result.message || 'Error al guardar');
            }
        } catch (error) {
            this.showNotif("Error al guardar: " + error.message, "error");
        }
    }
  },
  template: `
    <div class="w-full max-w-[98%] mx-auto px-2 py-1 relative">
       <!-- Notificación Toast -->
      <transition enter-active-class="transition ease-out duration-300" enter-from-class="transform opacity-0 translate-y-2" enter-to-class="transform opacity-100 translate-y-0" leave-active-class="transition ease-in duration-200" leave-from-class="transform opacity-100 translate-y-0" leave-to-class="transform opacity-0 translate-y-2">
        <div v-if="notification.show" :class="['fixed top-20 right-4 z-50 px-4 py-3 rounded shadow-lg text-white font-medium flex items-center gap-2', notification.type === 'error' ? 'bg-red-600' : 'bg-green-600']">
          <span v-if="notification.type === 'error'">⚠️</span>
          <span v-else>✅</span>
          {{ notification.message }}
        </div>
      </transition>

      <!-- Header -->
      <!-- Header -->
      <div class="bg-gradient-to-r from-gray-800 to-gray-700 rounded-lg shadow-md p-3 mb-2 text-white text-center md:text-left flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold mb-0">Calculadora de Producción</h1>
          <p class="text-gray-300 text-sm opacity-90">Predicción avanzada de Fases y Presiones de Fondo</p>
        </div>
      </div>

      <!-- Tabs Navigation -->
      <div class="bg-white rounded-lg shadow-sm mb-2 overflow-hidden flex flex-wrap border-b border-gray-100">
          <button @click="showTab('conversor')" :class="['flex-1 px-4 py-2 font-medium transition-colors duration-200 text-sm', activeTab === 'conversor' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50']">Conversor API</button>
          <button @click="showTab('yacimiento')" :class="['flex-1 px-4 py-2 font-medium transition-colors duration-200 text-sm', activeTab === 'yacimiento' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50']">1. Yacimiento</button>
          <button @click="showTab('mezcla')" :class="['flex-1 px-4 py-2 font-medium transition-colors duration-200 text-sm', activeTab === 'mezcla' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50']">2. Mezcla</button>
          <button @click="showTab('presiones')" :class="['flex-1 px-4 py-2 font-medium transition-colors duration-200 text-sm', activeTab === 'presiones' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50']">3. Presiones</button>
          <button @click="showTab('resultados')" :class="['flex-1 px-4 py-2 font-medium transition-colors duration-200 text-sm', activeTab === 'resultados' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50']">4. Resultados</button>
      </div>

      <!-- Tab Content -->
      <div class="bg-white rounded-lg shadow p-3 min-h-[300px]">
        
        <!-- Conversor API Tab -->
        <div v-if="activeTab === 'conversor'" class="space-y-4 animate-fade-in-up">
          <div class="border-l-4 border-indigo-500 pl-4 py-1">
            <h2 class="text-xl font-bold text-gray-800">Conversor de API a lb/ft³</h2>
            <p class="text-gray-500 text-sm">Ingrese los valores en grados API para obtener la densidad.</p>
          </div>
          
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div class="bg-gray-50 p-6 rounded-xl border border-gray-200">
              <h3 class="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <span>📝</span> Entradas API
              </h3>
              <div class="space-y-4">
                <div class="relative">
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">API Agua</label>
                  <input v-model="apiAgua" type="number" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow" placeholder="Ej. 10">
                </div>
                <div class="relative">
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">API Crudo</label>
                  <input v-model="apiCrudo" type="number" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow" placeholder="Ej. 30">
                </div>
                <div class="relative">
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Densidad Gas / SG <span class="text-xs font-normal normal-case text-gray-400">(entrada directa)</span></label>
                  <input v-model="apiGas" type="number" step="0.001" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow" placeholder="Ej. 0.1">
                </div>
              </div>
              
              <div class="mt-8">
                <button @click="convertirAPI" class="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 shadow-md transition-transform transform active:scale-95 mb-3 flex items-center justify-center gap-2">
                    <span class="text-lg">🔄</span> Calcular Densidades
                </button>

              </div>
            </div>
            
            <div class="bg-indigo-50 p-6 rounded-xl border border-indigo-100 flex flex-col justify-between">
              <div>
                <h3 class="font-semibold text-indigo-900 mb-4 flex items-center gap-2">
                  <span>📊</span> Resultados (lb/ft³)
                </h3>
                <div class="space-y-4">
                  <div class="flex flex-col bg-white p-3 rounded-lg shadow-sm">
                    <span class="text-sm font-medium text-gray-600 mb-1">Densidad Agua (pw)</span>
                    <input v-model="pwResultado" type="number" step="0.01" class="font-bold text-indigo-700 text-lg w-full border-b border-indigo-200 focus:outline-none focus:border-indigo-500 bg-transparent">
                  </div>
                  <div class="flex flex-col bg-white p-3 rounded-lg shadow-sm">
                    <span class="text-sm font-medium text-gray-600 mb-1">Densidad Crudo (po)</span>
                    <input v-model="poResultado" type="number" step="0.01" class="font-bold text-indigo-700 text-lg w-full border-b border-indigo-200 focus:outline-none focus:border-indigo-500 bg-transparent">
                  </div>
                  <div class="flex flex-col bg-white p-3 rounded-lg shadow-sm">
                    <span class="text-sm font-medium text-gray-600 mb-1">Densidad Gas (pg)</span>
                    <input v-model="pgResultado" type="number" step="0.001" class="font-bold text-indigo-700 text-lg w-full border-b border-indigo-200 focus:outline-none focus:border-indigo-500 bg-transparent">
                  </div>
                </div>
              </div>
              
              <button @click="transferirDensidades" class="w-full mt-auto pt-6 pb-2 bg-green-600 text-white font-bold py-4 px-6 rounded-lg hover:bg-green-700 shadow-lg flex justify-center items-center gap-2 transition-transform transform active:scale-95">
                <span>Transferir a Mezcla</span>
                <span class="text-xl">→</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Yacimiento Tab -->
        <div v-if="activeTab === 'yacimiento'" class="space-y-3">
          <div class="border-l-4 border-blue-500 pl-4 py-1">
             <h2 class="text-xl font-bold text-gray-800">Entradas de Yacimiento</h2>
          </div>
          
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <!-- Permeabilidades -->
            <div class="bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h3 class="font-semibold text-gray-800 mb-3 border-b pb-2 text-2xl">Permeabilidades</h3>
              <div class="space-y-3">
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">kw - Permeabilidad agua (mD)</span>
                  <input v-model="kw" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
                <label class="block">
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">ko - Permeabilidad crudo (mD)</span>
                  <input v-model="ko" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
                
                 <div class="relative flex py-2 items-center">
                    <div class="flex-grow border-t border-gray-300"></div>
                    <span class="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase font-bold">Opcional</span>
                    <div class="flex-grow border-t border-gray-300"></div>
                </div>

                <label class="block">
                  <span class="text-gray-700 text-sm font-bold text-indigo-600">kr - Relación (kw/ko) manual</span>
                  <input v-model="kr" type="number" step="0.0001" placeholder="Usar solo si no tiene kw y ko" class="mt-1 block w-full rounded-md border-indigo-300 bg-indigo-50 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
              </div>
            </div>
            
            <!-- Viscosidades -->
             <div class="bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h3 class="font-semibold text-gray-800 mb-3 border-b pb-2">Viscosidades</h3>
              <div class="space-y-3">
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">uo - Viscosidad crudo (cP)</span>
                  <input v-model="uo" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">uw - Viscosidad agua (cP)</span>
                  <input v-model="uw" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
              </div>
            </div>
            
            <!-- Presiones Yacimiento -->
             <div class="bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h3 class="font-semibold text-gray-800 mb-3 border-b pb-2">Presiones Yacimiento</h3>
              <div class="space-y-3">
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">Pew - P. yacimiento agua (psi)</span>
                  <input v-model="pew" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">Peo - P. yacimiento aceite (psi)</span>
                  <input v-model="peo" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
              </div>
            </div>
            
             <!-- Presiones Cara Arena -->
             <div class="bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h3 class="font-semibold text-gray-800 mb-3 border-b pb-2">Presiones en Cara de Arena</h3>
              <div class="space-y-3">
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">Psw - Pwf agua (psi)</span>
                  <input v-model="psw" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
                <label class="block">
                  <span class="text-gray-700 text-sm font-medium">Pso - Pwf aceite (psi)</span>
                  <input v-model="pso" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 px-3 py-2">
                </label>
              </div>
            </div>
          </div>
          
          <button @click="calcularFases" class="mt-4 bg-blue-600 text-black font-bold py-2 px-12 rounded-full hover:bg-blue-700 shadow-md mx-auto block transition-transform transform active:scale-95 text-sm">
             Calcular Fases
          </button>
        </div>

        <!-- Mezcla Tab -->
        <div v-if="activeTab === 'mezcla'" class="space-y-4">
           <div class="border-l-4 border-indigo-500 pl-4 py-1">
             <h2 class="text-xl font-bold text-gray-800">Propiedades de Mezcla</h2>
          </div>
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h3 class="font-semibold text-gray-700 mb-4">Fracciones Volumétricas</h3>
              <div class="space-y-4">
                  <label class="block">
                    <span class="text-gray-700 font-medium text-sm">Fracción de Agua (fw)</span>
                    <input v-model="fw" type="number" step="0.01" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring px-3 py-2">
                  </label>
                  <label class="block">
                    <span class="text-gray-700 font-medium text-sm">Fracción de Aceite (fo)</span>
                    <input v-model="fo" type="number" step="0.01" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring px-3 py-2">
                  </label>
                  <label class="block">
                    <span class="text-gray-700 font-medium text-sm">Fracción de Gas (fg)</span>
                    <input v-model="fg" type="number" step="0.01" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring px-3 py-2">
                    <p class="text-xs text-gray-400 mt-1">Si no aplica, deje en 0</p>
                  </label>
                  
                  <!-- Calculadora Opcional de Fracciones -->
                  <div class="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                    <p class="text-sm font-semibold text-gray-700 mb-2">¿No tiene las fracciones? Calcule usando caudales:</p>
                    <div class="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label class="block text-xs text-gray-600 mb-1">Caudal Aceite (qo)</label>
                        <input v-model="qo_input" type="number" class="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200" placeholder="Ej. 1000">
                      </div>
                      <div>
                        <label class="block text-xs text-gray-600 mb-1">Caudal Agua (qw)</label>
                        <input v-model="qw_input" type="number" class="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200" placeholder="Ej. 500">
                      </div>
                    </div>
                    <button @click="calcularFraccionesDesdeCaudales" class="w-full py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors">
                      Calcular Fo y Fw
                    </button>
                  </div>
              </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 class="font-semibold text-gray-700 mb-4">Densidades [lb/ft³]</h3>
                <div class="space-y-4">
                   <div class="flex items-center gap-3">
                     <span class="w-12 text-sm font-bold text-gray-500">Agua</span>
                     <input v-model="pw" type="number" step="0.01" class="flex-1 rounded-md border-gray-300 shadow-sm py-2 px-3">
                   </div>
                   <div class="flex items-center gap-3">
                     <span class="w-12 text-sm font-bold text-gray-500">Crudo</span>
                     <input v-model="po" type="number" step="0.01" class="flex-1 rounded-md border-gray-300 shadow-sm py-2 px-3">
                   </div>
                   <div class="flex items-center gap-3">
                     <span class="w-12 text-sm font-bold text-gray-500">Gas</span>
                     <input v-model="pg" type="number" step="0.01" class="flex-1 rounded-md border-gray-300 shadow-sm py-2 px-3">
                   </div>
                </div>
              </div>
              
              <button @click="calcularGradiente" class="mt-8 w-full bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 shadow-md transition-transform transform active:scale-95 flex items-center justify-center gap-2">
                 <span>⚙️</span> Calcular Gradiente
              </button>
            </div>
          </div>
        </div>

        <!-- Presiones Tab -->
        <div v-if="activeTab === 'presiones'" class="space-y-4">
           <div class="border-l-4 border-indigo-500 pl-4 py-1">
             <h2 class="text-xl font-bold text-gray-800">Cálculo de Presiones</h2>
          </div>
          
           <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="space-y-6">
               <div class="bg-gray-50 p-5 rounded-lg border border-gray-200">
                  <h3 class="font-semibold text-gray-800 mb-3">Parámetros del Pozo</h3>
                  <div class="space-y-3">
                    <label class="block">
                      <span class="text-gray-700 text-sm">Altura columna (Hnivel) [ft]</span>
                      <input v-model="hNivel" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm px-3 py-2">
                    </label>
                    <label class="block">
                      <span class="text-gray-700 text-sm">Pérdidas por fricción (ΔPfriccion) [psi]</span>
                      <input v-model="pFricc" type="number" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm px-3 py-2">
                    </label>
                  </div>
               </div>
            </div>
            
            <div class="space-y-6">
                 <div class="bg-indigo-50 p-5 rounded-lg border border-indigo-100">
                  <h3 class="font-semibold text-indigo-900 mb-3">Tipo de Cálculo</h3>
                  
                  <div class="flex gap-4 mb-4">
                     <label class="flex items-center cursor-pointer">
                        <input v-model="tipoCalculo" type="radio" value="A" class="form-radio text-indigo-600 focus:ring-indigo-500">
                        <span class="ml-2 font-medium">A. Calcular Pwf</span>
                     </label>
                     <label class="flex items-center cursor-pointer">
                        <input v-model="tipoCalculo" type="radio" value="B" class="form-radio text-indigo-600 focus:ring-indigo-500">
                        <span class="ml-2 font-medium">B. Calcular Pcsg</span>
                     </label>
                  </div>
                  
                  <div v-if="tipoCalculo === 'A'" class="animate-fade-in">
                     <label class="block">
                      <span class="text-indigo-800 text-sm font-bold">Pcsg registrada [psi]</span>
                      <input v-model="pCsg" type="number" class="mt-1 block w-full rounded-md border-indigo-300 shadow-sm px-3 py-2 bg-white">
                    </label>
                  </div>
                  
                   <div v-if="tipoCalculo === 'B'" class="animate-fade-in">
                     <label class="block">
                      <span class="text-indigo-800 text-sm font-bold">Pwf medida [psi]</span>
                      <input v-model="pWfMed" type="number" class="mt-1 block w-full rounded-md border-indigo-300 shadow-sm px-3 py-2 bg-white">
                    </label>
                  </div>
                 </div>
            </div>
           </div>
           
           <button @click="calcularPresion" class="mt-6 bg-blue-600 text-white font-bold py-3 px-8 rounded-full hover:bg-blue-700 shadow-lg mx-auto block transition-transform transform active:scale-95">
             Calcular Presión Final
          </button>
        </div>

        <!-- Resultados Tab -->
        <div v-if="activeTab === 'resultados'" class="space-y-4">
          <div class="flex justify-between items-center">
            <h2 class="text-2xl font-bold text-gray-800">Resultados del Informe</h2>
            <div class="flex items-center gap-4">
                <button @click="guardarBD" class="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors">
                    <span>💾</span> Guardar en BD
                </button>
                <button @click="limpiarResultados" class="text-sm text-red-500 hover:text-red-700 underline">Limpiar todo</button>
            </div>
          </div>
          
          <div v-if="Object.keys(resultados).length === 0" class="text-center py-12 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <p class="text-lg">No hay resultados calculados aún.</p>
            <p class="text-sm">Complete los pasos 1, 2 y 3.</p>
          </div>
          
          <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-8">
             <!-- Card Fases -->
             <div class="bg-white rounded-xl shadow border border-gray-100 p-0 overflow-hidden">
                <div class="bg-gray-100 px-4 py-3 border-b font-bold text-gray-700">Fases & Movilidades</div>
                <div class="p-4 space-y-2 text-sm">
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">R_movilidades</span> <span class="font-mono">{{ resultados.r_movilidades?.toFixed(4) }}</span></div>
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">Factor F</span> <span class="font-mono">{{ resultados.factor_f?.toFixed(4) }}</span></div>
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">Relación qw/qo</span> <span class="font-mono">{{ resultados.qw_qo?.toFixed(4) }}</span></div>
                   <div class="flex justify-between pt-2">
                      <span class="font-bold text-gray-700">BSW</span> 
                      <span class="font-bold text-blue-600 bg-blue-50 px-2 rounded">{{ (resultados.bsw_fraccion * 100)?.toFixed(2) }}%</span>
                   </div>
                </div>
             </div>
             
             <!-- Card Gradiente -->
             <div class="bg-white rounded-xl shadow border border-gray-100 p-0 overflow-hidden">
                <div class="bg-gray-100 px-4 py-3 border-b font-bold text-gray-700">Gradiente de Mezcla</div>
                <div class="p-4 space-y-2 text-sm">
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">fw (norm)</span> <span class="font-mono">{{ resultados.fw_norm?.toFixed(4) }}</span></div>
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">fo (norm)</span> <span class="font-mono">{{ resultados.fo_norm?.toFixed(4) }}</span></div>
                   <div class="flex justify-between border-b border-gray-50 pb-1"><span class="text-gray-500">fg (norm)</span> <span class="font-mono">{{ resultados.fg_norm?.toFixed(4) }}</span></div>
                   
                   <div class="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-400">
                     <div class="flex justify-between"><span>ρ Mezcla:</span> <span>{{ resultados.densidad_mezcla?.toFixed(2) }} lb/ft³</span></div>
                   </div>

                   <div class="flex justify-between pt-2">
                     <span class="font-bold text-gray-700">Gradiente</span>
                     <span class="font-bold text-indigo-600">{{ resultados.gradiente?.toFixed(4) }} psi/ft</span>
                   </div>
                </div>
             </div>
             
             <!-- Card Presión Final -->
             <div class="bg-gradient-to-br from-indigo-600 to-blue-500 rounded-xl shadow-lg p-0 overflow-hidden text-white flex flex-col">
                <div class="bg-white/10 px-4 py-3 border-b border-white/20 font-bold">Resultado Final</div>
                <div class="p-6 flex-1 flex flex-col items-center justify-center text-center">
                   <div class="text-5xl font-extrabold mb-1">{{ resultados.presion_final?.toFixed(1) }}</div>
                   <div class="text-indigo-100 text-sm font-medium uppercase tracking-wider">PSI</div>
                   <div class="mt-4 text-xs bg-black/20 px-3 py-1 rounded-full">{{ resultados.tipo_presion }} Calculada</div>
                </div>
             </div>
          </div>
        </div>
        
      </div>
    </div>
  `
};

const routes = [
  { path: '/', component: Home },
  { path: '/trend', component: TrendView },
  { path: '/sierra-trend', component: SierraTrend },
  { path: '/reports', component: Reports },
  { path: '/update', component: UpdateValue },
  { path: '/pid', component: PIDView },
  { path: '/calculos', component: CalculosView },
  { path: '/alarm-config', component: AlarmConfig },
  { path: '/alarm-log', component: AlarmLog },
  { path: '/login', component: Login },
  { path: '/logout', component: Logout },
];
const router = createRouter({ history: createWebHashHistory(), routes });

// Mover el contenedor SPA dentro del <main> para que reemplace al dashboard
const host = document.getElementById('spa-app');
const mainEl = document.getElementById('dashboard-content');
if (host && mainEl && host.parentElement !== mainEl) {
  mainEl.prepend(host);
}

// Alternar visibilidad entre Dashboard (main) y SPA según la ruta
function updateVisibility(path) {
  const showSpa = path !== '/';
  if (host) host.style.display = showSpa ? '' : 'none';
  if (mainEl) {
    // Oculta solo el contenido del dashboard, no el propio host que está dentro
    for (const child of Array.from(mainEl.children)) {
      if (child !== host) child.style.display = showSpa ? 'none' : '';
    }
  }
  // Si volvemos al Home, forzar resize de los charts principales
  if (!showSpa && window.resizeAllCharts) {
    setTimeout(window.resizeAllCharts, 10);
  }
  window.scrollTo(0, 0);
}

router.afterEach((to) => { updateVisibility(to.path); console.debug('route', to.path); });

router.beforeEach((to) => {
  return true;
});

const spa = createApp({});
spa.use(router);
router.isReady().then(() => updateVisibility(router.currentRoute.value.path));
spa.mount('#spa-app');

const bindSidebarLinks = () => {
  // Captura cualquier enlace con hash que pertenezca al SPA y usa Vue Router
  document.querySelectorAll('a[href^="#/"]').forEach(a => {
    a.addEventListener('click', (e) => {
      try {
        const href = a.getAttribute('href') || '';
        if (!href.startsWith('#/')) return;
        e.preventDefault();
        const path = href.slice(1); // '#/alarm-log' => '/alarm-log'
        router.push(path).then(() => updateVisibility(path)).catch(() => {});
      } catch (_) { /* noop */ }
    });
  });
};

bindSidebarLinks();
// Asegura que al cambiar el hash manualmente también se refleje la visibilidad
window.addEventListener('hashchange', () => updateVisibility(router.currentRoute.value.path));
