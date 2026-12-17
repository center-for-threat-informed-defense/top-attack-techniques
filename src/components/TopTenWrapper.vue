<template>
    <div id="calculator" class="pb-20">
        <div v-if="rankedList.length > 0"
            class="lg:grid hidden grid-cols-3 gap-4 w-5/6 mx-auto calculator-box auto-rows-fr">

            <div class="col-span-1 calculator-list">
                <TopTenSidebar :ranked-list="rankedList" :activeItemId="activeItemId" :allowDelete="allowDelete"
                    @set-active-index="(i: number) => activeItemId = i"
                    @delete-technique="(i: number) => $emit('deleteTechnique', i)" />
                <DownloadListButton :ranked-list="rankedList" />
            </div>
            <div class="col-span-2 h-full">
                <div class="calculator-details">
                    <div class="container-header">
                        <h2>
                            <span class=" text-ctid-light-blue">
                                {{ rankedList[activeItemId].tid }}
                            </span>
                            {{ rankedList[activeItemId].name }}
                        </h2>
                    </div>
                    <div>
                        <TopTenDetails :technique="rankedList[activeItemId]" />
                    </div>
                </div>
            </div>

        </div>
        <div v-if="rankedList.length > 0" class="w-5/6 mx-auto lg:hidden block">
            <TopTenAccordion :ranked-list="rankedList" :activeItemId="activeItemId" :allowDelete="allowDelete" />
            <DownloadListButton :ranked-list="rankedList" />
        </div>
        <div v-if="rankedList.length <= 0" class="mx-auto italic w-max">
            No techniques found for the given criteria.
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useCalculatorStore } from "../stores/calculator.store";
import TopTenSidebar from "../components/TopTenSidebar.vue"
import TopTenDetails from "../components/TopTenDetails.vue"
import TopTenAccordion from "../components/TopTenAccordion.vue"
import downloadjs from "downloadjs";
import { type Technique } from "../data/DataTypes"
import DownloadListButton from "./DownloadListButton.vue";

export default defineComponent({
    components: { TopTenSidebar, TopTenDetails, TopTenAccordion, DownloadListButton },
    data() {
        return {
            calculatorStore: useCalculatorStore(),
            activeItemId: 0,
        };
    },
    props: {
        rankedList: {
            type: Array<Technique>,
            required: true,
        },
        allowDelete: {
            type: Boolean,
            default: true,
        }
    },
    computed: {
        filters() {
            return this.calculatorStore.activeFilters;
        },
        scores() {
            return this.calculatorStore.systemScoreObj;
        },
    },
    methods: {
        setActiveIndex(index: number) {
            this.activeItemId = index
        },
        download() {
            downloadjs(JSON.stringify(this.rankedList.slice(0, 10)), "TopTenTechniques.json", "application/json")
        },
    },
});
</script>

<style scoped></style>
