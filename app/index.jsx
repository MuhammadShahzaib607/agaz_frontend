import { useRouter } from 'expo-router'
import React from 'react'
import { Text, TouchableOpacity } from 'react-native'
import { View } from 'react-native'

const index = () => {
    const router = useRouter()
  return (
 <View style={{padding: 60}}>
    <Text>Home page</Text>
    <TouchableOpacity onPress={()=> router.push("/login")}><Text>Login</Text></TouchableOpacity>
    <TouchableOpacity onPress={()=> router.push("/signup")}><Text>Signup</Text></TouchableOpacity>
    <TouchableOpacity onPress={()=> router.push("/profile")}><Text>Profile</Text></TouchableOpacity>
 </View>
  )
}

export default index