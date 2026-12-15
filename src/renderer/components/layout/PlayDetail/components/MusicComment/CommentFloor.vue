<template lang="pug">
div(:class="$style.container")
  ul
    li(v-for="item in comments" :key="item.id" :class="$style.listItem")
      div(:class="$style.content")
        div(:class="$style.left")
          img( :class="$style.avatar" :src="item.avatar || commentDefImg" @error="handleUserImg")
        div(:class="$style.right")
          div(:class="$style.info")
            div(:class="$style.baseInfo")
              div.select(:class="$style.name") {{ item.userName }}
              div(:class="$style.metaInfo")
                time(v-if="item.timeStr" :class="$style.label") {{ timeFormat(item.timeStr) }}
                div(v-if="item.location" :class="$style.label") {{ $t('comment__location', { location: item.location }) }}
            div(v-if="item.likedCount != null" :class="$style.likes")
              svg(:class="$style.likesIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" space="preserve")
                use(xlink:href="#icon-thumbs-up")
              | {{ item.likedCount }}
          p.select(:class="$style.comment_text") {{ item.text }}
          div(v-if="item.images?.length" :class="$style.comment_images")
            img(v-for="(url, index) in item.images" :key="index" :src="url" loading="lazy" decoding="async")
      comment-floor(v-if="item.reply && item.reply.length" :class="$style.reply_floor" :comments="item.reply")
</template>

<script>
import commentDefImg from '@renderer/assets/images/defaultUser.jpg'

export default {
  name: 'CommentFloor',
  props: {
    comments: {
      type: Array,
      default() {
        return []
      },
    },
  },
  data() {
    return {
      commentDefImg,
    }
  },
  methods: {
    timeFormat(time) {
      return time
      // return formatTime(new Date(time), true)
    },
    handleUserImg(event) {
      event.target.src = this.commentDefImg
    },
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

@padding: 15px;

// .container {

// }

.listItem {
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

.content {
  padding: 12px 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.88);
  display: flex;
}
.left {
  flex: none;
}
.avatar {
  width: 36px;
  height: 36px;
  object-fit: cover;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}
.right {
  flex: auto;
  min-width: 0;
  margin-left: 12px;
}

.info {
  display: flex;
  flex-flow: row nowrap;
  gap: 15px;
  width: 100%;
  min-height: 36px;
  line-height: 1.3;
  color: rgba(255, 255, 255, 0.52);
}
.baseInfo {
  height: 100%;
  flex: auto;
  display: flex;
  min-width: 0;
  flex-flow: column nowrap;
  justify-content: center;
  gap: 2px;
}
.metaInfo {
  display: flex;
  flex-flow: row nowrap;
  min-width: 0;
  gap: 10px;
  overflow: hidden;
}
.name {
  flex: 0 1 auto;
  min-width: 0;
  .mixin-ellipsis-1();
  color: rgba(255, 255, 255, 0.92);
  font-weight: 500;
}
.label {
  flex: none;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.48);
}
.likes {
  flex: none;
  font-size: 11.5px;
  text-align: right;
  padding-top: 2px;
  align-self: flex-start;
  color: rgba(255, 255, 255, 0.62);
}
.likesIcon {
  width: 12px;
  height: 12px;
  margin-right: 4px;
  color: var(--qq-accent);
}
.comment_text {
  text-align: justify;
  font-size: 13.5px;
  line-height: 1.55;
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.86);
  word-break: break-all;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}
.comment_images {
  display: flex;
  flex-flow: row wrap;
  gap: 6px;
  margin-top: 8px;

  img {
    max-width: 220px;
    border-radius: 6px;
  }
}

.reply_floor {
  padding: 0 12px;
  margin-left: 44px;
  border-radius: 8px;
  &:last-child {
    margin-bottom: 12px;
  }
  .listItem:last-child {
    border-bottom: none;
  }
  .right {
    margin-right: 6px;
  }

  background-color: rgba(255, 255, 255, 0.06);
}


</style>
