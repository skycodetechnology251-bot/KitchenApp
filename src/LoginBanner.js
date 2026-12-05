import React, { useEffect, useRef, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { space } from './theme';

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
    <View style={styles.wrap}>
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

      <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={12} style={[styles.skip, { top: topInset + space(3) }]}>
        <Text style={styles.skipText}>{skipLabel}</Text>
      </Pressable>

      {many ? (
        <View style={styles.dots} accessibilityLabel={`Banner ${index + 1} of ${banners.length}`}>
          {banners.map((b, i) => <View key={b.id} style={[styles.dot, i === index && styles.dotOn]} />)}
        </View>
      ) : null}
    </View>
  );
}

function Slide({ banner, width, topInset }) {
  const source = banner.image_url ? { uri: banner.image_url } : banner.image_source;
  const hasText = !!(banner.title || banner.subtitle);
  const body = (
    <View style={[styles.slideIn, { paddingTop: topInset + 64 }]}>
      {source && hasText ? <View style={styles.shade} /> : null}
      <Text style={styles.brand}>daily table</Text>
      {banner.title ? <Text style={[styles.title, { color: banner.text_color }]}>{banner.title}</Text> : null}
      {banner.subtitle ? <Text style={[styles.subtitle, { color: banner.text_color }]}>{banner.subtitle}</Text> : null}
    </View>
  );
  return (
    <View style={{ width, backgroundColor: banner.bg_color }} accessibilityLabel={[banner.title, banner.subtitle].filter(Boolean).join('. ')}>
      {source ? (
        <ImageBackground source={source} style={{ flex: 1 }} resizeMode="cover">{body}</ImageBackground>
      ) : body}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 380, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  slideIn: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space(5), paddingBottom: space(10) },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '65%', backgroundColor: 'rgba(0,0,0,0.42)' },
  brand: { color: 'rgba(255,255,255,0.9)', fontSize: 18, fontWeight: '900', letterSpacing: -0.5, fontStyle: 'italic', position: 'absolute', top: 0, left: space(5) },
  title: { fontSize: 30, lineHeight: 35, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, lineHeight: 21, fontWeight: '600', marginTop: space(2), opacity: 0.95 },
  skip: { position: 'absolute', right: space(5), paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.28)' },
  skipText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  dots: { position: 'absolute', bottom: space(4), alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotOn: { width: 18, backgroundColor: '#fff' },
});
