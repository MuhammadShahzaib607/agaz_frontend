import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatPrice } from '../home/formatPrice';
import { colors, spacing } from '../home/theme';
import { FormField, SuggestionField } from '../profile/FormField';
import { CITIES, COUNTRIES } from '../profile/locations';
import Chip from './Chip';
import { AMENITIES, EMPTY_FILTERS, ROOM_COUNTS, UNITS } from './filters';

const digits = (text) => text.replace(/\D/g, '');
const decimal = (text) => {
    const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
    return rest.length ? `${whole}.${rest.join('')}` : whole;
};
const inverted = (min, max) => min !== '' && max !== '' && Number(min) > Number(max);

const Section = ({ title, children }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
        {children}
    </View>
);

const Choice = ({ options, value, onChange }) => (
    <View style={styles.chips}>
        {['', ...options].map((option) => (
            <Chip key={option || 'any'} label={option || 'Any'} active={value === option} onPress={() => onChange(option)} />
        ))}
    </View>
);

// Mounted only while open. Nothing is applied until "Show Properties".
const FilterSheet = ({ filters, onClose, onApply }) => {
    const insets = useSafeAreaInsets();
    const [draft, setDraft] = useState(filters);
    const set = (key) => (value) => setDraft((current) => ({ ...current, [key]: value }));

    const priceError = inverted(draft.minPrice, draft.maxPrice);
    const areaError = inverted(draft.minArea, draft.maxArea);
    const invalid = priceError || areaError;

    // Purpose and type belong to the chips on the screen, not to this sheet
    const reset = () => setDraft({ ...EMPTY_FILTERS, purpose: filters.purpose, propertyType: filters.propertyType });

    const priceField = (key, label) => (
        <View style={styles.half}>
            <FormField
                label={label}
                value={draft[key]}
                onChangeText={(text) => set(key)(digits(text))}
                keyboardType="number-pad"
                placeholder="Any"
                hint={Number(draft[key]) > 0 && <Text style={styles.hint}>{formatPrice(Number(draft[key]))}</Text>}
            />
        </View>
    );

    const areaField = (key, label) => (
        <View style={styles.half}>
            <FormField
                label={label}
                value={draft[key]}
                onChangeText={(text) => set(key)(decimal(text))}
                keyboardType="decimal-pad"
                placeholder="Any"
            />
        </View>
    );

    return (
        <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.root} behavior="padding">
                <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close filters" />
                <View style={styles.sheet} accessibilityViewIsModal>
                    <View style={styles.header}>
                        <Text style={styles.title} accessibilityRole="header">Filters</Text>
                        <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
                            <Ionicons name="close" size={24} color={colors.text} />
                        </Pressable>
                    </View>

                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        <Section title="Price (PKR)">
                            <View style={styles.row}>
                                {priceField('minPrice', 'Minimum')}
                                {priceField('maxPrice', 'Maximum')}
                            </View>
                            {priceError && <Text style={styles.error}>Minimum price is higher than maximum.</Text>}
                        </Section>

                        <Section title="Area">
                            <View style={styles.row}>
                                {areaField('minArea', 'Minimum')}
                                {areaField('maxArea', 'Maximum')}
                            </View>
                            {areaError && <Text style={styles.error}>Minimum area is higher than maximum.</Text>}
                            <Choice options={UNITS} value={draft.sizePostfix} onChange={set('sizePostfix')} />
                            {!draft.sizePostfix && !!(draft.minArea || draft.maxArea) && (
                                <Text style={styles.hint}>Choose a unit, or sizes in all units are compared together.</Text>
                            )}
                        </Section>

                        <Section title="Bedrooms">
                            <Choice options={ROOM_COUNTS} value={draft.bedrooms} onChange={set('bedrooms')} />
                        </Section>

                        <Section title="Bathrooms">
                            <Choice options={ROOM_COUNTS} value={draft.bathrooms} onChange={set('bathrooms')} />
                        </Section>

                        <Section title="Location">
                            <SuggestionField label="City" options={CITIES} value={draft.city} onChangeText={set('city')} placeholder="Any city" />
                            <SuggestionField label="Country" options={COUNTRIES} value={draft.country} onChangeText={set('country')} placeholder="Any country" />
                        </Section>

                        <Section title="Amenities">
                            <View style={styles.chips}>
                                {AMENITIES.map(({ key, label, icon }) => (
                                    <Chip key={key} label={label} icon={icon} active={draft[key]} onPress={() => set(key)(!draft[key])} />
                                ))}
                            </View>
                        </Section>
                    </ScrollView>

                    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
                        <Pressable style={[styles.button, styles.reset]} onPress={reset} accessibilityRole="button">
                            <Text style={styles.resetText}>Reset</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.button, styles.apply, invalid && styles.disabled]}
                            onPress={() => onApply(draft)}
                            disabled={invalid}
                            accessibilityRole="button"
                        >
                            <Text style={styles.applyText}>Show Properties</Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
    sheet: { height: '85%', backgroundColor: colors.background, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
    header: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingTop: spacing.sm },
    title: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    content: { padding: spacing.lg, gap: spacing.xl },
    section: { gap: spacing.sm },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    row: { flexDirection: 'row', gap: spacing.md },
    half: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm },
    hint: { fontSize: 12, color: '#777777' },
    error: { fontSize: 12, color: colors.danger },
    footer: {
        flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md,
        backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: '#E3E8E3',
    },
    button: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
    reset: { flex: 1, borderWidth: 1, borderColor: '#E3E8E3' },
    resetText: { fontSize: 15, fontWeight: '700', color: colors.text },
    apply: { flex: 2, backgroundColor: colors.primary },
    applyText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
    disabled: { opacity: 0.45 },
});

export default FilterSheet;
