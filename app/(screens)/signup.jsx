import React, { useEffect, useState } from 'react';
import { 
    StyleSheet, Text, View, TextInput, TouchableOpacity, 
    KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator 
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons'; 
import { BASE_URL } from '../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SignupScreen = () => {
    const router = useRouter();
    
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const checkToken = async ()=> {
        const token = await AsyncStorage.getItem('userToken');
      if (token) { router.replace('/'); return; }
    }

    useEffect(()=> {
        checkToken()
    }, [])

    const handleSignup = async () => {
        const { username, email, password, confirmPassword } = formData;

        // Validations
        if (!username || !email || !password || !confirmPassword) {
            return Alert.alert("Error", "All fields are required");
        }
        if (password !== confirmPassword) {
            return Alert.alert("Error", "Passwords do not match");
        }
        if (password.length < 8) {
            return Alert.alert("Error", "Password must be at least 8 characters");
        }

        setLoading(true);
        try {
            const response = await axios.post(`${BASE_URL}/auth/signup`, {
                username,
                email,
                password
            });

            if (response.data.success) {
                Alert.alert("Success", "Account created! Please login.");
                router.push('/login'); // Login page par navigate karein
            }
        } catch (error) {
            const msg = error.response?.data?.message || "Signup failed";
            Alert.alert("Error", msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.headerSection}>
                    <Text style={styles.heading}>Create Account</Text>
                    <Text style={styles.subHeading}>Join us to find your perfect home</Text>
                </View>

                <View style={styles.formSection}>
                    {/* Username Field */}
                    <TextInput 
                        style={styles.input}
                        placeholder="Username"
                        placeholderTextColor="#a0a0a0"
                        value={formData.username}
                        onChangeText={(txt) => setFormData({...formData, username: txt})}
                    />

                    {/* Email Field */}
                    <TextInput 
                        style={styles.input}
                        placeholder="Email Address"
                        placeholderTextColor="#a0a0a0"
                        value={formData.email}
                        onChangeText={(txt) => setFormData({...formData, email: txt})}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    {/* Password Field with Eye Icon */}
                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.passwordInput}
                            placeholder="Password"
                            placeholderTextColor="#a0a0a0"
                            value={formData.password}
                            onChangeText={(txt) => setFormData({...formData, password: txt})}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color="#2E7D32" />
                        </TouchableOpacity>
                    </View>

                    {/* Confirm Password Field with Eye Icon */}
                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.passwordInput}
                            placeholder="Confirm Password"
                            placeholderTextColor="#a0a0a0"
                            value={formData.confirmPassword}
                            onChangeText={(txt) => setFormData({...formData, confirmPassword: txt})}
                            secureTextEntry={!showConfirmPassword}
                        />
                        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                            <Ionicons name={showConfirmPassword ? "eye-off" : "eye"} size={22} color="#2E7D32" />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity 
                        style={[styles.signupBtn, loading && { opacity: 0.7 }]} 
                        onPress={handleSignup}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.signupBtnText}>Sign Up</Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push('/login')} style={styles.loginLink}>
                        <Text style={styles.footerText}>
                            Already have an account? <Text style={styles.loginText}>Login</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',

    },
    scrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 25,
        paddingTop: 60,
        paddingBottom: 20,
        justifyContent: "center"
    },
    headerSection: {
        marginBottom: 35,
    },
    heading: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#1B5E20',
    },
    subHeading: {
        fontSize: 16,
        color: '#666',
        marginTop: 5,
    },
    formSection: {
        width: '100%',
    },
    input: {
        backgroundColor: '#F1F8E9',
        height: 55,
        borderRadius: 12,
        paddingHorizontal: 15,
        fontSize: 16,
        color: '#1B5E20',
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#C8E6C9',
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F8E9',
        height: 55,
        borderRadius: 12,
        paddingHorizontal: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#C8E6C9',
    },
    passwordInput: {
        flex: 1,
        fontSize: 16,
        color: '#1B5E20',
    },
    signupBtn: {
        backgroundColor: '#2E7D32',
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        elevation: 3,
    },
    signupBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    loginLink: {
        marginTop: 25,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: '#666',
    },
    loginText: {
        color: '#2E7D32',
        fontWeight: 'bold',
    },
});

export default SignupScreen;