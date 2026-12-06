import React, { useEffect, useRef, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { cx } from './ui';

/**
 * The top of the login screen, set by head office in Admin → Banners → App login screen.
 * One banner shows on its own; several slide every 4 seconds with dots underneath.
 * With no banners from the server, the picture bundled in assets/login-banner.png is shown.
 */
export default function LoginBanner({ banners, topInset, skipLabel, onSkip }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scroller = useRef(null);
  const many = banners.length > 1;

  useEffect(() => {
    if (!many) return undefined;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % banners.length;
        scroller.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(t);
  }, [many, banners.length, width]);

  return (
    <View className="h-[380px] overflow-hidden rounded-b-[28px]">
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        scrollEnabled={many}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {banners.map((b) => (
          <Slide key={b.id} banner={b} width={width} topInset={topInset} />
        ))}
      </ScrollView>

      <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={12} className="absolute right-5 rounded-full bg-black/30 px-3.5 py-1.5" style={{ top: topInset + 12 }}>
        <Text className="text-sm font-bold text-white">{skipLabel}</Text>
      </Pressable>

      {many ? (
        <View className="absolute bottom-4 flex-row gap-1.5 self-center" accessibilityLabel={`Banner ${index + 1} of ${banners.length}`}>
          {banners.map((b, i) => <View key={b.id} className={cx('h-1.5 rounded-full', i === index ? 'w-[18px] bg-white' : 'w-1.5 bg-white/50')} />)}
        </View>
      ) : null}
    </View>
  );
}

function Slide({ banner, width, topInset }) {
  const source = banner.image_url ? { uri: banner.image_url } : banner.image_source;
  const hasText = !!(banner.title || banner.subtitle);
  const body = (
    <View className="flex-1 justify-end px-5 pb-10" style={{ paddingTop: topInset + 64 }}>
      {source && hasText ? <View className="absolute bottom-0 left-0 right-0 h-[65%] bg-black/40" /> : null}
      <Text className="absolute left-5 top-0 text-lg font-black italic tracking-tight text-white/90">daily table</Text>
      {banner.title ? <Text className="text-[30px] font-black leading-[35px] tracking-tight" style={{ color: banner.text_color }}>{banner.title}</Text> : null}
      {banner.subtitle ? <Text className="mt-2 text-body font-semibold opacity-95" style={{ color: banner.text_color }}>{banner.subtitle}</Text> : null}
    </View>
  );
  return (
    <View style={{ width, backgroundColor: banner.bg_color }} accessibilityLabel={[banner.title, banner.subtitle].filter(Boolean).join('. ')}>
      {source ? (
        <ImageBackground source={source} className="flex-1" resizeMode="cover">{body}</ImageBackground>
      ) : body}
    </View>
  );
}
