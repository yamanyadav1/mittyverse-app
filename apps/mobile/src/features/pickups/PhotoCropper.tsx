import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Modal, PanResponder, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components/ui';
import type { UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';

export type Crop = { x: number; y: number; width: number; height: number };
export type DraftPortrait = UploadFile & { crop: Crop };
export type PickedPortrait = UploadFile & { width: number; height: number };

export async function pickPortrait(): Promise<PickedPortrait | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.width || !asset.height)
    throw new Error('Could not read this photo. Choose a JPG or PNG.');
  return {
    uri: asset.uri,
    type: asset.mimeType ?? 'image/jpeg',
    name: asset.fileName ?? 'portrait.jpg',
    width: asset.width,
    height: asset.height,
  };
}

export function PhotoCropper({
  photo,
  onCancel,
  onConfirm,
}: {
  photo: PickedPortrait;
  onCancel: () => void;
  onConfirm: (photo: DraftPortrait) => void;
}) {
  const { colors } = useAppTheme();
  const window = useWindowDimensions();
  const width = Math.min(234, window.width - 64, (window.height - 300) * 0.75);
  const height = (width * 4) / 3;
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const base = Math.max(width / photo.width, height / photo.height);
  const imageWidth = photo.width * base * zoom;
  const imageHeight = photo.height * base * zoom;
  const limitX = (imageWidth - width) / 2;
  const limitY = (imageHeight - height) / 2;
  const [start, setStart] = useState(offset);
  const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      setStart(offset);
    },
    onPanResponderMove: (_event, gesture) =>
      setOffset({
        x: clamp(start.x + gesture.dx, limitX),
        y: clamp(start.y + gesture.dy, limitY),
      }),
  });
  const crop = {
    x: (limitX - offset.x) / imageWidth,
    y: (limitY - offset.y) / imageHeight,
    width: width / imageWidth,
    height: height / imageHeight,
  };
  function changeZoom(value: number) {
    const next = Math.max(1, Math.min(3, value));
    setZoom(next);
    setOffset({
      x: clamp(offset.x, (photo.width * base * next - width) / 2),
      y: clamp(offset.y, (photo.height * base * next - height) / 2),
    });
  }
  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 24, gap: 18 }}>
          <AppText variant="heading">Adjust photo</AppText>
          <AppText muted style={{ textAlign: 'center' }}>
            Drag the photo to centre the face. Use − and + to zoom.
          </AppText>
          <View
            accessibilityLabel="Photo crop area"
            {...pan.panHandlers}
            style={{
              width,
              height,
              overflow: 'hidden',
              borderRadius: 12,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Image
              source={{ uri: photo.uri }}
              contentFit="fill"
              style={{
                position: 'absolute',
                width: imageWidth,
                height: imageHeight,
                left: -limitX + offset.x,
                top: -limitY + offset.y,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                inset: 0,
                borderWidth: 2,
                borderColor: colors.primary,
                borderRadius: 12,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Button
              title="−"
              accessibilityLabel="Zoom out"
              variant="outline"
              disabled={zoom <= 1}
              onPress={() => changeZoom(zoom - 0.25)}
            />
            <AppText>{Math.round(zoom * 100)}%</AppText>
            <Button
              title="+"
              accessibilityLabel="Zoom in"
              variant="outline"
              disabled={zoom >= 3}
              onPress={() => changeZoom(zoom + 0.25)}
            />
          </View>
          <Button
            title="Reset photo"
            variant="ghost"
            onPress={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          />
          <AppText variant="caption" muted>
            Photo will upload only when you save the card.
          </AppText>
          <View style={{ width: '100%', maxWidth: 360, gap: 10 }}>
            <Button
              title="Use photo"
              onPress={() =>
                onConfirm({ uri: photo.uri, name: photo.name, type: photo.type, crop })
              }
            />
            <Button title="Cancel photo" variant="ghost" onPress={onCancel} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
