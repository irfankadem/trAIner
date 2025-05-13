import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProfileViewScreen from '../screens/ProfileViewScreen';
import UserProfileScreen from '../screens/UserProfileScreen';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ProfileMain"
        component={ProfileViewScreen}
        options={{ title: 'Profilim' }}
      />
      <Stack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ title: 'Profili Düzenle' }}
      />
    </Stack.Navigator>
  );
}
