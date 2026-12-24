import React, { useEffect, useState } from 'react';
import { 
    StyleSheet, Text, View, TextInput, TouchableOpacity, 
    KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
    Image 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BASE_URL } from '../utils/constants';
import { clearSession } from '../../components/sync/toggleSync';
import { useRouter } from 'expo-router';
// GOOGLE-AUTH-DISABLED (temporary) import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons'; 
// GOOGLE-AUTH-DISABLED (temporary) import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

const LoginScreen = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    // GOOGLE-AUTH-DISABLED (temporary) const [googleLoading, setGoogleLoading] = useState(false); 
    
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    
    const router = useRouter();

    useEffect(() => {
        // GOOGLE-AUTH-DISABLED (temporary) GoogleSignin.configure({
        //     webClientId: '731604709070-l0rl36pfdte4uh37qrhq1ai60id7v89r.apps.googleusercontent.com',
        //     offlineAccess: true,
        // });
        clearSession();
        checkToken();
    }, []);

    const checkToken = async () => {
        const token = await AsyncStorage.getItem('userToken');
        if (token) { router.replace('/'); return; }
    }

    const handleLogin = async () => {
        if (!email || !password || !confirmPassword) {
            return Alert.alert("Error", "Please fill all fields");
        }
        if (password !== confirmPassword) {
            return Alert.alert("Error", "Passwords do not match");
        }
        if (password.length < 8) {
            return Alert.alert("Error", "Password must be at least 8 characters");
        }

        setLoading(true);
        try {
            const response = await axios.post(`${BASE_URL}/auth/login`, { email, password });
            
            if (response.data.success) {
                const token = response.data.data.token;
                await AsyncStorage.setItem('userToken', token);
                clearSession(); // nothing from an earlier user may carry over
                router.push("/");
            }
        } catch (error) {
            const msg = error.response?.data?.message || "Something went wrong";
            Alert.alert("Login Failed", msg);
        } finally {
            setLoading(false);
        }
    };

    /* GOOGLE-AUTH-DISABLED (temporary)
    const handleGoogleLogin = async () => {
        try {
            setGoogleLoading(true);
            await GoogleSignin.hasPlayServices();
            
            try {
                await GoogleSignin.signOut();
            } catch (e) {
            }

            const userInfo = await GoogleSignin.signIn();
            
            const response = await axios.post(`${BASE_URL}/auth/continue-with-google`, {
                email: userInfo.data.user.email,
                username: userInfo.data.user.name,
                googleId: userInfo.data.user.id
            });

            if (response.data.success) {
                const token = response.data.data.token;
                await AsyncStorage.setItem('userToken', token);
                router.replace("/");
            }
        } catch (error) {
            if (error.code === statusCodes.SIGN_IN_CANCELLED) {
                console.log("User cancelled login");
            } else {
                Alert.alert("Google Login Error", error.message);
            }
        } finally {
            setGoogleLoading(false);
        }
    };
    GOOGLE-AUTH-DISABLED (temporary) */

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.headerSection}>
                    <Text style={styles.heading}>Welcome Back</Text>
                    <Text style={styles.subHeading}>Discover your dream property today</Text>
                </View>

                <View style={styles.formSection}>
                    <TextInput 
                        style={styles.input}
                        placeholder="Email Address"
                        placeholderTextColor="#a0a0a0"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.passwordInput}
                            placeholder="Password"
                            placeholderTextColor="#a0a0a0"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons 
                                name={showPassword ? "eye-off" : "eye"} 
                                size={22} 
                                color="#2E7D32" 
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.passwordContainer}>
                        <TextInput 
                            style={styles.passwordInput}
                            placeholder="Confirm Password"
                            placeholderTextColor="#a0a0a0"
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry={!showConfirmPassword}
                        />
                        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                            <Ionicons 
                                name={showConfirmPassword ? "eye-off" : "eye"} 
                                size={22} 
                                color="#2E7D32" 
                            />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity 
                        style={[styles.loginBtn, loading && { opacity: 0.7 }]} 
                        onPress={handleLogin}
                        disabled={loading} // GOOGLE-AUTH-DISABLED (temporary) was: loading || googleLoading
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.loginBtnText}>Login</Text>
                        )}
                    </TouchableOpacity>

                    {/* GOOGLE-AUTH-DISABLED (temporary)
                    <View style={styles.orContainer}>
                        <View style={styles.line} />
                        <Text style={styles.orText}>OR</Text>
                        <View style={styles.line} />
                    </View>

                    <TouchableOpacity 
                        style={[styles.googleBtn, googleLoading && { opacity: 0.7 }]}
                        onPress={handleGoogleLogin}
                        disabled={loading || googleLoading}
                    >
                        {googleLoading ? (
                            <ActivityIndicator color="#2E7D32" />
                        ) : (
                            <View style={styles.googleContent}>
                                <FontAwesome name="google" size={20} color="#DB4437" />
                                <Text style={styles.googleBtnText}>Continue with Google</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    GOOGLE-AUTH-DISABLED (temporary) */}

                    <TouchableOpacity 
                        onPress={() => router.push('/signup')}
                        style={styles.signupLink}
                    >
                        <Text style={styles.footerText}>
                            Don't have an account? <Text style={styles.signupText}>Signup</Text>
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
        justifyContent: 'center',
    },
    headerSection: {
        marginBottom: 40,
    },
    heading: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#1B5E20',
        letterSpacing: 0.5,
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
        height: '100%',
    },
    loginBtn: {
        backgroundColor: '#2E7D32',
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    loginBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    orContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: '#E0E0E0',
    },
    orText: {
        marginHorizontal: 10,
        color: '#999',
        fontWeight: '500',
        fontSize: 14,
    },
    googleBtn: {
        backgroundColor: '#FFFFFF',
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    googleContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    googleBtnText: {
        color: '#333',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 12,
    },
    signupLink: {
        marginTop: 25,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: '#666',
    },
    signupText: {
        color: '#2E7D32',
        fontWeight: 'bold',
    },
});

export default LoginScreen;