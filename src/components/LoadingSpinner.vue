<template>
    <span
        class="loading-spinner"
        role="status"
        :style="{ '--spinner-size': sizeValue, color, borderWidth: strokeWidthValue }"
    >
        <span class="sr-only">Loading…</span>
    </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(defineProps<{
    /** Outer diameter as a number in pixels or a CSS length. Defaults to 24px. */
    size?: number | string;
    /** Ring color as a CSS color value. Defaults to the surrounding text color. */
    color?: string;
    /** Ring thickness as a number in pixels or a CSS length. Defaults to 2px. */
    strokeWidth?: number | string;
}>(), {
    size: 24,
    color: "currentColor",
    strokeWidth: 2,
});

const sizeValue = computed(() => typeof props.size === "number" ? `${props.size}px` : props.size);
const strokeWidthValue = computed(() => typeof props.strokeWidth === "number" ? `${props.strokeWidth}px` : props.strokeWidth);
</script>

<style scoped>
.loading-spinner {
    display: inline-block;
    box-sizing: border-box;
    width: var(--spinner-size);
    height: var(--spinner-size);
    flex: none;
    vertical-align: middle;
    border: solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 0.75s linear infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

@media (prefers-reduced-motion: reduce) {
    .loading-spinner {
        animation: none;
    }
}
</style>
