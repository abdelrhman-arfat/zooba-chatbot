/**
 * Copy-ready Vue 3 composable snippet for loading the standalone chatbot widget.
 */
export const VUE_CHATBOT_SNIPPET = `<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

const props = withDefaults(
  defineProps<{
    apiKey: string;
    scriptUrl?: string;
    position?: "bottom-right" | "bottom-left";
  }>(),
  {
    scriptUrl: "/agent.js",
    position: "bottom-right",
  }
);

let scriptEl: HTMLScriptElement | null = null;

onMounted(() => {
  scriptEl = document.createElement("script");
  scriptEl.src = props.scriptUrl;
  scriptEl.async = true;
  scriptEl.dataset.apiKey = props.apiKey;
  scriptEl.dataset.position = props.position;
  document.body.appendChild(scriptEl);
});

onUnmounted(() => {
  scriptEl?.remove();
  document.getElementById("zb-chatbot-widget-root")?.remove();
});
</script>`;
