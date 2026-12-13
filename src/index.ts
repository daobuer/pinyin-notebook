/** 引入全局样式；Vite 会处理 Tailwind、PostCSS 和 Autoprefixer，并将结果打包为本地 CSS。 */
import './index.css';
/** 引入应用初始化函数，业务逻辑与浏览器入口保持分离，便于维护。 */
import { initApp } from './main';

/** 浏览器入口：DOM 中的 #app 已存在，立即解析当前 hash 并完成首次渲染。 */
initApp();
