import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportFullBackup, importFullBackup } from '../lib/storage';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';
import { BrutalButton } from './Brutal';
import type { Wardrobe } from '../types';
import { showAlert } from './AlertHost';

type Props = {
  visible: boolean;
  onClose: () => void;
  onRestoreSuccess: (wardrobe: Wardrobe) => void;
};

export function BackupModal({ visible, onClose, onRestoreSuccess }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [showRestoreInput, setShowRestoreInput] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const backupJson = await exportFullBackup();
      const filename = `atelier_wardrobe_backup_${Date.now()}.json`;
      const tempFile = new File(Paths.cache, filename);
      if (tempFile.exists) tempFile.delete();
      tempFile.create();
      tempFile.write(backupJson);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(tempFile.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Atelier Wardrobe Backup',
        });
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        showAlert('Sharing Unavailable', 'File sharing is not available on this device.');
      }
    } catch {
      showAlert('Export Failed', 'Could not generate wardrobe backup file.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!importJsonText.trim()) {
      showAlert('Empty Backup', 'Please paste the backup JSON data to restore.');
      return;
    }

    try {
      setIsImporting(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const result = await importFullBackup(importJsonText.trim());
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert(
        'Restore Complete',
        `Successfully restored ${result.items.length} wardrobe pieces and ${result.outfits.length} saved looks.`
      );
      onRestoreSuccess({ items: result.items, categories: result.categories });
      setShowRestoreInput(false);
      setImportJsonText('');
      onClose();
    } catch (err: any) {
      showAlert('Restore Failed', err.message || 'Invalid or corrupted backup JSON data.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityLabel="Dismiss backup modal"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.modalCard}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" style={styles.modalTitle}>Backup</Text>
              <Text style={styles.modalSubtitle}>Export or restore your offline atelier data</Text>
            </View>
            <Pressable
              accessibilityLabel="Close backup modal"
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyScroll}
          >
            {/* Export Card */}
            <View style={styles.actionSectionCard}>
              <View style={styles.sectionIconRow}>
                <View style={[styles.sectionIconWrap, { backgroundColor: c.lime }]}>
                  <Ionicons name="cloud-upload-outline" size={20} color="#111111" />
                </View>
                <View style={styles.sectionInfo}>
                  <Text style={styles.sectionTitle}>Export Wardrobe</Text>
                  <Text style={styles.sectionDesc}>
                    Save your entire clothing catalogue, saved lookbook flatlays, and wear history as a single JSON file.
                  </Text>
                </View>
              </View>

              <BrutalButton
                label="Export JSON backup"
                icon="share-outline"
                accessibilityLabel="Export wardrobe backup"
                onPress={handleExport}
                busy={isExporting}
                stretch
              />
            </View>

            {/* Restore Card */}
            <View style={styles.actionSectionCard}>
              <View style={styles.sectionIconRow}>
                <View style={[styles.sectionIconWrap, { backgroundColor: c.pink }]}>
                  <Ionicons name="cloud-download-outline" size={20} color="#111111" />
                </View>
                <View style={styles.sectionInfo}>
                  <Text style={styles.sectionTitle}>Restore Wardrobe</Text>
                  <Text style={styles.sectionDesc}>
                    Restore your wardrobe catalogue from a previously exported backup file.
                  </Text>
                </View>
              </View>

              {!showRestoreInput ? (
                <BrutalButton
                  label="Paste backup data"
                  icon="document-text-outline"
                  tone="paper"
                  accessibilityLabel="Enter restore data"
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowRestoreInput(true);
                  }}
                  stretch
                />
              ) : (
                <View style={styles.restoreInputBox}>
                  <TextInput
                    value={importJsonText}
                    onChangeText={setImportJsonText}
                    placeholder="Paste exported JSON content here..."
                    placeholderTextColor={c.onSurfaceVariant}
                    multiline
                    numberOfLines={4}
                    style={styles.jsonInput}
                  />

                  <View style={styles.restoreActionsRow}>
                    <BrutalButton
                      label="Cancel"
                      tone="paper"
                      size="compact"
                      accessibilityLabel="Cancel restore"
                      onPress={() => setShowRestoreInput(false)}
                      style={styles.flex}
                    />
                    <BrutalButton
                      label="Restore data"
                      tone="pink"
                      size="compact"
                      accessibilityLabel="Confirm restore"
                      onPress={handleConfirmRestore}
                      busy={isImporting}
                      style={styles.flex}
                    />
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
    modalCard: {
      backgroundColor: c.surface,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      borderWidth: brutal.border,
      borderBottomWidth: 0,
      borderColor: c.ink,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 36,
      maxHeight: '80%',
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 },
    headerText: { flex: 1 },
    modalTitle: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface },
    modalSubtitle: { fontFamily: fonts.medium, fontSize: 13, color: c.onSurfaceVariant, marginTop: 2 },
    closeBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bodyScroll: { gap: 16, paddingBottom: 12 },
    actionSectionCard: {
      backgroundColor: c.cardBg,
      borderRadius: shapes.xl,
      padding: 16,
      borderWidth: brutal.border,
      borderColor: c.ink,
    },
    sectionIconRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
    sectionIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 21,
      borderWidth: brutal.border,
      borderColor: '#111111',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sectionInfo: { flex: 1 },
    sectionTitle: { fontFamily: fonts.extraBold, fontSize: 17, letterSpacing: -0.3, color: c.onSurface, marginBottom: 3 },
    sectionDesc: { fontFamily: fonts.medium, fontSize: 13, color: c.onSurfaceVariant, lineHeight: 18 },
    restoreInputBox: { marginTop: 4, gap: 12 },
    jsonInput: {
      backgroundColor: c.surface,
      borderWidth: brutal.border,
      borderColor: c.ink,
      borderRadius: shapes.md,
      padding: 12,
      fontFamily: fonts.medium,
      fontSize: 12,
      color: c.onSurface,
      minHeight: 96,
      textAlignVertical: 'top',
    },
    restoreActionsRow: { flexDirection: 'row', gap: 10 },
    flex: { flex: 1 },
    pressed: { opacity: 0.8 },
  });
}
