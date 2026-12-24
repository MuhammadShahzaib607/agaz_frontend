import React from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../home/theme';

export const Field = ({ label, value, onChangeText, hint, error, placeholder }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            style={[styles.input, !!error && styles.inputError]}
            value={value}
            onChangeText={onChangeText}
            keyboardType="decimal-pad"
            placeholder={placeholder}
            placeholderTextColor={colors.inactive}
            accessibilityLabel={label}
            maxLength={18}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!error && !!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
);

// Header with a back arrow over a scrolling page that stays clear of the keyboard
const ToolScreen = ({ title, children }) => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <View style={styles.header}>
                <Pressable style={styles.back} onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </Pressable>
                <Text style={styles.title} accessibilityRole="header">{title}</Text>
            </View>
            <KeyboardAvoidingView style={styles.flex} behavior="padding">
                <ScrollView
                    contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
    back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, fontSize: 22, fontWeight: '700', color: colors.text },
    content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.lg },
    field: { gap: spacing.xs },
    label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    input: {
        minHeight: 52, paddingHorizontal: spacing.lg, fontSize: 18, color: colors.text,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.card, ...shadow,
    },
    inputError: { borderColor: colors.danger },
    hint: { fontSize: 13, color: colors.textSecondary },
    error: { fontSize: 13, color: colors.danger },
});

export default ToolScreen;
