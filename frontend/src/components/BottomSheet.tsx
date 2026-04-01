import React, {useEffect} from 'react';
import {View, StyleSheet, Dimensions, ViewStyle} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

const {height: SCREEN_HEIGHT} = Dimensions.get('window');

interface BottomSheetProps {
  children: React.ReactNode;
  snapPoints?: number[];
  initialSnapPoint?: number;
  style?: ViewStyle;
}

export default function BottomSheet({
  children,
  snapPoints = [0.52, 0.85],
  initialSnapPoint = 0,
  style,
}: BottomSheetProps) {
  const translateY = useSharedValue(0);
  const context = useSharedValue({y: 0});
  const currentSnapIndex = useSharedValue(initialSnapPoint);

  useEffect(() => {
    translateY.value = withSpring(-SCREEN_HEIGHT * snapPoints[initialSnapPoint], {
      damping: 50,
      stiffness: 400,
    });
  }, []);

  const findClosestSnapPoint = (currentY: number) => {
    'worklet';
    let closestIndex = 0;
    let minDistance = Math.abs(currentY + SCREEN_HEIGHT * snapPoints[0]);

    for (let i = 1; i < snapPoints.length; i++) {
      const distance = Math.abs(currentY + SCREEN_HEIGHT * snapPoints[i]);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = i;
      }
    }

    return closestIndex;
  };

  const gesture = Gesture.Pan()
    .onStart(() => {
      context.value = {y: translateY.value};
    })
    .onUpdate(event => {
      const newY = context.value.y + event.translationY;
      const maxY = -SCREEN_HEIGHT * snapPoints[snapPoints.length - 1];
      const minY = -SCREEN_HEIGHT * snapPoints[0];

      translateY.value = Math.max(maxY, Math.min(minY, newY));
    })
    .onEnd(event => {
      const snapIndex = findClosestSnapPoint(translateY.value);
      currentSnapIndex.value = snapIndex;

      translateY.value = withSpring(-SCREEN_HEIGHT * snapPoints[snapIndex], {
        damping: 50,
        stiffness: 400,
        velocity: event.velocityY,
      });
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{translateY: translateY.value}],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.container, animatedStyle, style]}>
        <View style={styles.handle} />
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: SCREEN_HEIGHT,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT,
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    paddingTop: 16,
  },
  handle: {
    width: 64,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e9e9e9',
    alignSelf: 'center',
    marginBottom: 24,
  },
});
