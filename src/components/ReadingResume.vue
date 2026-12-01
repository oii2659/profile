<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { buildReadingResume } from '../lib/reading'
import type { ResumeDocument } from '../lib/resume'
import ResumeIcon from './ResumeIcon.vue'
import ReadingSection from './ReadingSection.vue'

const props = defineProps<{ document: ResumeDocument; expandAll?: boolean }>()
const model = computed(() => buildReadingResume(props.document))
const mainSections = computed(() => model.value.sections.filter(section => !['overview', 'skills'].includes(section.kind)))
const skills = computed(() => model.value.sections.filter(section => section.kind === 'skills'))
const overview = computed(() => model.value.sections.filter(section => section.kind === 'overview'))
const root = ref<HTMLElement>()
const expanded = ref(new Set<string>())
const visibleItems = computed(() => props.expandAll
  ? new Set(model.value.sections.flatMap(section => section.items.map(item => item.id)))
  : expanded.value)
function toggled(id: string, event: Event) {
  const next = new Set(expanded.value)
  if ((event.target as HTMLDetailsElement).open) next.add(id)
  else next.delete(id)
  expanded.value = next
}
function preventPreviewCollapse(event: MouseEvent) {
  if (props.expandAll && (event.target as Element).closest('summary')) event.preventDefault()
}
async function reveal(id: string) {
  if (!model.value.sections.some(section => section.items.some(item => item.id === id))) return
  expanded.value = new Set([...expanded.value, id])
  await nextTick()
  root.value?.querySelector(`#${id}`)?.scrollIntoView({ block: 'start' })
}
defineExpose({ reveal })
</script>

<template>
  <main ref="root" class="scan-resume" :aria-label="document.profile.name + '个人简历速览'" @click.capture="preventPreviewCollapse">
    <header class="scan-header">
      <div class="scan-identity">
        <div>
          <h1>{{ document.profile.name }}</h1>
          <p id="resume-intention" class="scan-role" aria-label="求职意向">{{ document.profile.jobIntention }}</p>
        </div>
        <img class="profile-portrait" src="../assets/portrait.png" :alt="document.profile.name + '的简历照'" width="193" height="263" />
      </div>
      <section class="profile-information" aria-labelledby="profile-information">
        <h2 id="profile-information">基本信息</h2>
        <div class="mobile-contact">
          <a :href="'mailto:' + document.profile.email"><ResumeIcon name="mail" /><span class="contact-label">邮箱</span><span class="contact-value">{{ document.profile.email }}</span></a>
          <a :href="'tel:' + document.profile.phone"><ResumeIcon name="phone" /><span class="contact-label">电话</span><span class="contact-value">{{ document.profile.phone }}</span></a>
          <div><ResumeIcon name="user" /><span class="contact-label">年龄</span><span>{{ document.profile.age }} 岁</span></div>
          <div v-if="document.profile.gender"><span class="gender-symbol" aria-hidden="true">{{ { '女': '♀', '男': '♂' }[document.profile.gender] ?? '⚥' }}</span><span>性别</span><span>{{ document.profile.gender }}</span></div>
        </div>
      </section>
    </header>
    <div class="resume-columns">
      <div class="resume-main">
        <ReadingSection v-for="section in overview" :key="section.id" :section="section" :expanded="visibleItems" :overview-content="model.overviewContent" @toggle="toggled" />
        <ReadingSection v-for="section in mainSections" :key="section.id" :section="section" :expanded="visibleItems" @toggle="toggled" />
      </div>
      <aside class="resume-sidebar" aria-label="教育背景与专业技能">
        <section class="scan-section resume-education" aria-labelledby="resume-education">
          <h2 id="resume-education"><span>教育背景</span></h2>
          <div class="education-entry">
            <strong>{{ document.education.school }}</strong>
            <p>{{ document.education.degree }}</p>
            <time>{{ document.education.period }}</time>
            <div v-if="model.educationDetails" class="resume-content education-details" v-html="model.educationDetails" />
          </div>
        </section>
        <ReadingSection v-for="section in skills" :key="section.id" :section="section" :expanded="visibleItems" @toggle="toggled" />
      </aside>
    </div>
  </main>
</template>
