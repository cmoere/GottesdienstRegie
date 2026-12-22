/** Ids of the ready-made notice slides; shared by the media window, the main process and the control window. */
export const NOTICE_TOPIC_IDS=['phone','smoking','alcohol'] as const;
export const NOTICE_DESIGN_IDS=['sign','night','split','banner','minimal','calm','badge','row','signal','frame','bilingual','sidebar','watermark','card','footer'] as const;
export type NoticeTopicId=(typeof NOTICE_TOPIC_IDS)[number];
export type NoticeDesignId=(typeof NOTICE_DESIGN_IDS)[number];
export const isNoticeTopicId=(value:unknown):value is NoticeTopicId=>typeof value==='string'&&(NOTICE_TOPIC_IDS as readonly string[]).includes(value);
export const isNoticeDesignId=(value:unknown):value is NoticeDesignId=>typeof value==='string'&&(NOTICE_DESIGN_IDS as readonly string[]).includes(value);
