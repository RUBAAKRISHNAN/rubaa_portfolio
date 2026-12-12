import {
  siAngular, siBootstrap, siC, siCplusplus, siCss, siDjango, siDocker, siDrizzle, siExpress, siFastapi, siFigma,
  siFirebase, siFlask, siGit, siGithub, siGooglechrome, siGraphql, siGsap, siHtml5, siJavascript, siJsonwebtokens,
  siJupyter, siLinux, siMongodb, siMysql, siNextdotjs, siNginx, siNodedotjs, siNpm, siNumpy, siOpenapiinitiative,
  siOpenjdk, siOpencv, siPandas, siPostgresql, siPostman, siPrisma, siPython, siPytorch, siReact, siRedis, siRedux,
  siSass, siScikitlearn, siSpringboot, siSqlite, siSupabase, siTailwindcss, siTensorflow, siThreedotjs, siTypescript,
  siVercel, siVite, siVuedotjs, siZod,
} from "simple-icons";

/**
 * Curated subset of Simple Icons (CC0-1.0). Only these are bundled — the rest
 * of the library is tree-shaken away. Icons are matched by an explicit slug
 * set in the admin, or by technology name.
 */
type Icon = { title: string; path: string; hex: string };

export const TECH_ICONS: Record<string, Icon> = {
  angular: siAngular, bootstrap: siBootstrap, c: siC, cplusplus: siCplusplus, css: siCss, django: siDjango,
  docker: siDocker, drizzle: siDrizzle, express: siExpress, fastapi: siFastapi, figma: siFigma, firebase: siFirebase,
  flask: siFlask, git: siGit, github: siGithub, googlechrome: siGooglechrome, graphql: siGraphql, gsap: siGsap,
  html5: siHtml5, javascript: siJavascript, jsonwebtokens: siJsonwebtokens, jupyter: siJupyter, linux: siLinux,
  mongodb: siMongodb, mysql: siMysql, nextdotjs: siNextdotjs, nginx: siNginx, nodedotjs: siNodedotjs, npm: siNpm,
  numpy: siNumpy, openapiinitiative: siOpenapiinitiative, java: siOpenjdk, opencv: siOpencv, pandas: siPandas,
  postgresql: siPostgresql, postman: siPostman, prisma: siPrisma, python: siPython, pytorch: siPytorch,
  react: siReact, redis: siRedis, redux: siRedux, sass: siSass, scikitlearn: siScikitlearn, springboot: siSpringboot,
  sqlite: siSqlite, supabase: siSupabase, tailwindcss: siTailwindcss, tensorflow: siTensorflow, threedotjs: siThreedotjs,
  typescript: siTypescript, vercel: siVercel, vite: siVite, vuedotjs: siVuedotjs, zod: siZod,
};

/** Name → slug aliases for automatic matching of tech badges. */
const ALIASES: Record<string, string> = {
  html: "html5", "html5": "html5", css: "css", css3: "css", javascript: "javascript", js: "javascript",
  typescript: "typescript", ts: "typescript", react: "react", "react.js": "react", reactjs: "react",
  "next.js": "nextdotjs", nextjs: "nextdotjs", "node.js": "nodedotjs", nodejs: "nodedotjs", node: "nodedotjs",
  express: "express", "express.js": "express", expressjs: "express", "rest apis": "openapiinitiative",
  "rest api": "openapiinitiative", rest: "openapiinitiative", postgresql: "postgresql", postgres: "postgresql",
  mysql: "mysql", mongodb: "mongodb", sqlite: "sqlite", git: "git", github: "github", python: "python",
  pytorch: "pytorch", "drizzle orm": "drizzle", drizzle: "drizzle", zod: "zod", jwt: "jsonwebtokens",
  "chrome apis": "googlechrome", chrome: "googlechrome", "java": "java", "java (fundamentals)": "java",
  tailwind: "tailwindcss", "tailwind css": "tailwindcss", supabase: "supabase", docker: "docker", redis: "redis",
  "three.js": "threedotjs", threejs: "threedotjs", gsap: "gsap", vite: "vite", prisma: "prisma",
  firebase: "firebase", "c++": "cplusplus", numpy: "numpy", pandas: "pandas", "scikit-learn": "scikitlearn",
  tensorflow: "tensorflow", opencv: "opencv", "vue": "vuedotjs", "vue.js": "vuedotjs", angular: "angular",
  "spring boot": "springboot", django: "django", flask: "flask", fastapi: "fastapi", graphql: "graphql",
  postman: "postman", figma: "figma", linux: "linux", npm: "npm", vercel: "vercel", redux: "redux", sass: "sass",
};

export function resolveTechIcon(nameOrSlug: string, explicitSlug?: string): Icon | null {
  const slug = (explicitSlug && explicitSlug.trim().toLowerCase()) || ALIASES[nameOrSlug.trim().toLowerCase()];
  return (slug && TECH_ICONS[slug]) || null;
}

export const ICON_SLUGS = Object.keys(TECH_ICONS).sort();
