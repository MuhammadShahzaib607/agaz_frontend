import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useNavigation, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { usePreventRemove } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BASE_URL } from '../utils/constants';
import { getAuthConfig } from '../../components/home/api';
import { MessageState } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import EditProfileSkeleton from '../../components/profile/EditProfileSkeleton';
import { FormField, FormSection, SuggestionField } from '../../components/profile/FormField';
import { CITIES, COUNTRIES } from '../../components/profile/locations';
import PhotoPicker from '../../components/profile/PhotoPicker';
import RoleSelector from '../../components/profile/RoleSelector';
import uploadPhoto from '../../components/profile/uploadPhoto';

const BIO_LIMIT = 300;

// Exactly the fields sent to PUT /auth/edit-user. Email is deliberately not one of them.
const toForm = (user) => ({
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    phone: user.phone || '',
    role: user.role || 'Buyer',
    country: user.country || '',
    city: user.city || '',
    description: user.description || '',
    profilePic: user.profilePic || '',
});

const phoneError = (phone) => {
    if (!phone.trim()) return null;
    const digits = phone.replace(/\D/g, '').length;
    return /^[+\d\s()-]+$/.test(phone) && digits >= 7 && digits <= 15 ? null : 'Enter a valid phone number';
};

const useKeyboardVisible = () => {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
        const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
        return () => { show.remove(); hide.remove(); };
    }, []);
    return visible;
};

const EditProfileScreen = () => {
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const keyboardVisible = useKeyboardVisible();

    const [original, setOriginal] = useState(null);
    const [form, setForm] = useState(null);
    const [account, setAccount] = useState({ email: '', username: '' });
    const [photo, setPhoto] = useState(null); // local uri of a newly picked photo
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [exit, setExit] = useState(null); // 'saved' | 'login'
    const busy = useRef(false); // blocks a second tap before the button re-renders
    const uploaded = useRef(null); // { uri, url }, so a retry does not upload twice

    const load = useCallback(async () => {
        setLoadFailed(false);
        try {
            const config = await getAuthConfig();
            if (!config) return setExit('login');

            const response = await axios.get(`${BASE_URL}/auth/get-me`, config);
            const user = response.data?.data;
            if (!response.data?.success || !user) throw new Error('Unexpected response');

            setOriginal(toForm(user));
            setForm(toForm(user));
            setAccount({ email: user.email || '', username: user.username || '' });
        } catch (error) {
            if (error.response?.status === 401) {
                await AsyncStorage.removeItem('userToken');
                setExit('login');
                return;
            }
            console.warn('Edit profile load failed:', error.response?.status ?? error.message);
            setLoadFailed(true);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const dirty = !!form && (!!photo || Object.keys(form).some((key) => form[key] !== original[key]));

    // Covers the back arrow, Android back and the iOS swipe
    usePreventRemove((dirty || saving) && !exit, ({ data }) => {
        if (saving) return;
        Alert.alert('Discard changes?', 'Your edits have not been saved.', [
            { text: 'Keep editing', style: 'cancel' },
            { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
        ]);
    });

    // Leaves only after the guard above has been switched off by the render
    useEffect(() => {
        if (exit === 'saved') router.dismissTo('/profile');
        if (exit === 'login') {
            if (router.canDismiss()) router.dismissAll();
            router.replace('/login');
        }
    }, [exit, router]);

    const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: false,
                quality: 0.7,
            });
            if (!result.canceled) setPhoto(result.assets[0].uri);
        } catch (error) {
            console.warn('Image picker failed:', error.message);
            Alert.alert('Could not open your photos', 'Please try again.');
        }
    };

    // Only a changed number is checked, so an older one never blocks other edits
    const phoneMessage = form && form.phone !== original.phone ? phoneError(form.phone) : null;

    const fail = (message) => {
        setSaveError(message);
        Alert.alert('Update failed', message);
    };

    const save = async () => {
        if (busy.current || !dirty || phoneMessage) return;
        busy.current = true;
        setSaving(true);
        setSaveError(null);
        Keyboard.dismiss();

        try {
            const body = { ...form };

            if (photo) {
                if (uploaded.current?.uri !== photo) {
                    setUploading(true);
                    try {
                        uploaded.current = { uri: photo, url: await uploadPhoto(photo) };
                    } catch (error) {
                        console.warn('Photo upload failed:', error.message);
                        fail('Your photo could not be uploaded, so nothing was saved. Please try again.');
                        return;
                    } finally {
                        setUploading(false);
                    }
                }
                body.profilePic = uploaded.current.url;
            }

            const config = await getAuthConfig();
            if (!config) return setExit('login');

            const response = await axios.put(`${BASE_URL}/auth/edit-user`, body, config);
            if (!response.data?.success) {
                fail(response.data?.message || 'Something went wrong');
                return;
            }
            Alert.alert('Success', 'Profile updated successfully!');
            setExit('saved');
        } catch (error) {
            if (error.response?.status === 401) {
                await AsyncStorage.removeItem('userToken');
                setExit('login');
                return;
            }
            fail(error.response?.data?.message || 'Could not reach the server. Check your connection.');
        } finally {
            busy.current = false;
            setSaving(false);
        }
    };

    const disabled = !dirty || saving || !!phoneMessage;
    const overLimit = !!form && form.description.length > BIO_LIMIT;

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />

            <View style={styles.topBar}>
                <Pressable
                    style={styles.back}
                    onPress={() => router.back()}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                >
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </Pressable>
                <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>Edit Profile</Text>
                <View style={styles.back} />
            </View>

            <KeyboardAvoidingView style={styles.flex} behavior="padding">
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {!form && (loadFailed ? (
                        <MessageState
                            icon="cloud-offline-outline"
                            title="Could not load your profile"
                            message="Check your connection and try again."
                            actionLabel="Retry"
                            onAction={load}
                        />
                    ) : (
                        <EditProfileSkeleton />
                    ))}

                    {form && (
                        // Nothing can be changed while it is being sent
                        <View style={styles.form} pointerEvents={saving ? 'none' : 'auto'}>
                            <PhotoPicker
                                uri={photo || form.profilePic}
                                name={form.firstName || account.username}
                                uploading={uploading}
                                disabled={saving}
                                onPress={pickImage}
                            />

                            <FormSection title="Personal">
                                <FormField label="First name" value={form.firstName} onChangeText={set('firstName')} placeholder="First name" />
                                <FormField label="Last name" value={form.lastName} onChangeText={set('lastName')} placeholder="Last name" />
                                <FormField label="Email" value={account.email} locked />
                            </FormSection>

                            <FormSection title="Contact">
                                <FormField
                                    label="Phone"
                                    value={form.phone}
                                    onChangeText={set('phone')}
                                    placeholder="Phone number"
                                    keyboardType="phone-pad"
                                    error={phoneMessage}
                                />
                                <SuggestionField label="Country" options={COUNTRIES} value={form.country} onChangeText={set('country')} placeholder="Country" />
                                <SuggestionField label="City" options={CITIES} value={form.city} onChangeText={set('city')} placeholder="City" />
                            </FormSection>

                            <FormSection title="I am a">
                                <RoleSelector value={form.role} onChange={set('role')} />
                            </FormSection>

                            <FormSection title="About">
                                <FormField
                                    label="Bio"
                                    value={form.description}
                                    onChangeText={set('description')}
                                    placeholder="Tell us about yourself..."
                                    multiline
                                    // A longer saved bio is kept whole; it can be shortened but not extended
                                    maxLength={Math.max(BIO_LIMIT, form.description.length)}
                                    hint={(
                                        <Text style={[styles.counter, overLimit && styles.counterOver]}>
                                            {form.description.length}/{BIO_LIMIT}
                                        </Text>
                                    )}
                                />
                            </FormSection>
                        </View>
                    )}
                </ScrollView>

                {form && (
                    <View style={[styles.footer, { paddingBottom: keyboardVisible ? spacing.md : Math.max(insets.bottom, spacing.md) }]}>
                        {!!saveError && <Text style={styles.saveError} accessibilityLiveRegion="polite">{saveError}</Text>}
                        <Pressable
                            style={[styles.save, disabled && !saving && styles.saveDisabled]}
                            onPress={save}
                            disabled={disabled}
                            accessibilityRole="button"
                            accessibilityLabel="Save changes"
                            accessibilityState={{ disabled, busy: saving }}
                        >
                            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>Save Changes</Text>}
                        </Pressable>
                    </View>
                )}
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs, minHeight: 52 },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: colors.text },
    content: { padding: spacing.lg, paddingBottom: spacing.xl },
    form: { gap: spacing.xl },
    counter: { alignSelf: 'flex-end', fontSize: 12, color: '#777777' },
    counterOver: { color: colors.warning },
    footer: {
        paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm,
        backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: '#E3E8E3',
    },
    saveError: { fontSize: 12, color: colors.danger, textAlign: 'center' },
    save: {
        minHeight: 52, borderRadius: 14, backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
    },
    saveDisabled: { opacity: 0.45 },
    saveText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default EditProfileScreen;
