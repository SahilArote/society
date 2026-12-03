import 'package:flutter/material.dart';
import '../../services/app_info_service.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import '../../core/constants/app_typography.dart';
import '../../core/utils/haptic_helper.dart';
import '../../core/widgets/confirmation_dialog.dart';
import '../../core/widgets/custom_app_bar.dart';
import '../../services/api_service.dart';
import '../../services/auth_service.dart';
import '../auth/login_screen.dart';
import '../household/family_members_screen.dart';
import '../household/flat_details_screen.dart';
import '../household/vehicles_screen.dart';
import '../community/widgets/ugc_moderation_sheets.dart';

/// Resident Profile & Settings Screen.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _isDeletingAccount = false;

  Future<void> _handleLogout(BuildContext context) async {
    if (_isDeletingAccount) return;
    final confirmed = await ConfirmationDialog.show(
      context,
      title: 'Sign Out of NexGate',
      message: 'Are you sure you want to sign out? You will need your mobile number to log back in.',
      confirmLabel: 'Sign Out',
      isDestructive: true,
      icon: Icons.logout_rounded,
    );

    if (confirmed == true) {
      await AuthService.logout();
      if (!context.mounted) return;
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (route) => false,
      );
    }
  }

  Future<void> _handleDeleteAccountFlow(BuildContext context) async {
    if (_isDeletingAccount) return;
    setState(() => _isDeletingAccount = true);

    try {
      final deletedSuccessfully = await showDialog<bool>(
        context: context,
        barrierDismissible: false,
        builder: (_) => const _DeleteAccountConfirmationDialog(),
      );

      if (deletedSuccessfully == true) {
        await AuthService.completeAccountDeletionCleanup();
        if (!context.mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Your account and personal data have been permanently deleted.'),
            backgroundColor: AppColors.success,
          ),
        );
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
          (route) => false,
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isDeletingAccount = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = AuthService.currentUser.value;
    final name = user?.name ?? 'Resident';
    final flat = user?.flatNumber ?? 'Unit';
    final wing = user?.wing ?? '';
    final mobile = user?.mobile ?? '';
    final society = user?.societyName ?? 'Eco Residency Co-operative Housing Society Ltd';

    return Scaffold(
      backgroundColor: AppColors.mainBackground,
      appBar: const CustomAppBar(
        title: 'My Profile & Settings',
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 14.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // User Profile Header Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: AppDimensions.roundedLarge,
                  border: Border.all(color: AppColors.border),
                  boxShadow: AppDimensions.subtleShadow,
                ),
                child: Row(
                  children: [
                    Container(
                      width: 56,
                      height: 56,
                      decoration: const BoxDecoration(
                        gradient: AppColors.brandGradient,
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: Text(
                          name.isNotEmpty ? name[0].toUpperCase() : 'R',
                          style: AppTypography.displayMedium.copyWith(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            name,
                            style: AppTypography.titleMedium.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: AppColors.lightPurple,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  'Flat $flat ${wing.isNotEmpty ? "($wing)" : ""}',
                                  style: AppTypography.caption.copyWith(
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.deepPurple,
                                    fontSize: 10,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (mobile.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              '+91 $mobile',
                              style: AppTypography.caption.copyWith(
                                color: AppColors.secondaryText,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // Residence Management Group
              Text('RESIDENCE & HOUSEHOLD', style: AppTypography.sectionHeader),
              const SizedBox(height: 8),
              _buildSettingsGroup([
                _SettingsTile(
                  icon: Icons.apartment_rounded,
                  iconColor: AppColors.primaryBlue,
                  iconBg: AppColors.lightBlue,
                  title: 'Society Unit & Flat Details',
                  subtitle: '$society • Flat $flat',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const FlatDetailsScreen()),
                    );
                  },
                ),
                _SettingsTile(
                  icon: Icons.family_restroom_rounded,
                  iconColor: const Color(0xFFDB2777),
                  iconBg: const Color(0xFFFCE7F3),
                  title: 'Household Family Members',
                  subtitle: 'Register family & access permissions',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const FamilyMembersScreen()),
                    );
                  },
                ),
                _SettingsTile(
                  icon: Icons.directions_car_rounded,
                  iconColor: AppColors.warning,
                  iconBg: const Color(0xFFFEF3C7),
                  title: 'Registered Vehicles',
                  subtitle: 'Authorized parking & gate access tags',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const VehiclesScreen()),
                    );
                  },
                ),
              ]),

              const SizedBox(height: 24),

              // App Version, Sign Out & Account Deletion
              Text('SYSTEM', style: AppTypography.sectionHeader),
              const SizedBox(height: 8),
              _buildSettingsGroup([
                FutureBuilder<String>(
                  future: AppInfoService.getAppVersionString(),
                  builder: (context, snapshot) {
                    final versionText = snapshot.data ?? 'NexGate Resident';

                    return _SettingsTile(
                      icon: Icons.info_outline_rounded,
                      iconColor: AppColors.secondaryText,
                      iconBg: AppColors.mainBackground,
                      title: 'NexGate Resident App',
                      subtitle: versionText,
                      onTap: () {},
                    );
                  },
                ),
                _SettingsTile(
                  icon: Icons.block_rounded,
                  iconColor: AppColors.secondaryText,
                  iconBg: AppColors.mainBackground,
                  title: 'Blocked Community Users',
                  subtitle: 'Review or unblock neighbors hidden from your feed',
                  onTap: () => showBlockedUsersSheet(context),
                ),
                _SettingsTile(
                  icon: Icons.logout_rounded,
                  iconColor: AppColors.error,
                  iconBg: AppColors.errorBackground,
                  title: 'Sign Out',
                  subtitle: 'Log out of this resident device',
                  isDestructive: true,
                  onTap: () => _handleLogout(context),
                ),
                _SettingsTile(
                  icon: Icons.delete_forever_rounded,
                  iconColor: AppColors.error,
                  iconBg: AppColors.errorBackground,
                  title: 'Delete Account',
                  subtitle: 'Permanently delete your resident profile & data',
                  isDestructive: true,
                  onTap: () => _handleDeleteAccountFlow(context),
                ),
              ]),

              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSettingsGroup(List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: AppDimensions.roundedLarge,
        border: Border.all(color: AppColors.border),
        boxShadow: AppDimensions.subtleShadow,
      ),
      child: Column(
        children: List.generate(children.length, (index) {
          return Column(
            children: [
              children[index],
              if (index < children.length - 1)
                const Divider(height: 1, indent: 56),
            ],
          );
        }),
      ),
    );
  }
}

class _SettingsTile extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final Color iconBg;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final bool isDestructive;

  const _SettingsTile({
    required this.icon,
    required this.iconColor,
    required this.iconBg,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.isDestructive = false,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () {
        HapticHelper.lightImpact();
        onTap();
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: iconBg,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: iconColor, size: 20),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTypography.titleSmall.copyWith(
                      color: isDestructive ? AppColors.error : AppColors.primaryText,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: AppTypography.caption.copyWith(
                      color: AppColors.secondaryText,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              color: AppColors.secondaryText,
              size: 20,
            ),
          ],
        ),
      ),
    );
  }
}

class _DeleteAccountConfirmationDialog extends StatefulWidget {
  const _DeleteAccountConfirmationDialog();

  @override
  State<_DeleteAccountConfirmationDialog> createState() => _DeleteAccountConfirmationDialogState();
}

class _DeleteAccountConfirmationDialogState extends State<_DeleteAccountConfirmationDialog> {
  final TextEditingController _confirmController = TextEditingController();
  bool _isDeleting = false;
  String? _errorMessage;

  bool get _canConfirm => !_isDeleting && _confirmController.text.trim().toUpperCase() == 'DELETE';

  @override
  void dispose() {
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submitDeletion() async {
    if (!_canConfirm) return;

    setState(() {
      _isDeleting = true;
      _errorMessage = null;
    });

    try {
      final ok = await ApiService.deleteAccount(confirmation: 'DELETE');
      if (!mounted) return;
      if (ok) {
        Navigator.of(context).pop(true);
      } else {
        setState(() {
          _isDeleting = false;
          _errorMessage = 'Account deletion could not be confirmed by the server.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isDeleting = false;
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_isDeleting,
      child: AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        titlePadding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
        contentPadding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
        actionsPadding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
        title: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: AppColors.errorBackground,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.delete_forever_rounded, color: AppColors.error, size: 22),
            ),
            const SizedBox(width: 12),
            const Expanded(
              child: Text(
                'Delete Account Permanently',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primaryText,
                ),
              ),
            ),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'This action is permanent and cannot be undone. Deleting your account will permanently erase:',
                style: TextStyle(fontSize: 13, color: AppColors.secondaryText, height: 1.4),
              ),
              const SizedBox(height: 8),
              const Text(
                '• Your resident profile and society flat link\n'
                '• Household family members and vehicle tags\n'
                '• Visitor invites, gate approval logs, and Lost & Found posts\n'
                '• Push notification tokens and active sessions',
                style: TextStyle(fontSize: 12.5, color: AppColors.primaryText, height: 1.45),
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppColors.mainBackground,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.border),
                ),
                child: const Text(
                  'Accounting notice: Paid society maintenance receipts and transaction references remain in anonymized society financial records without your personal profile.',
                  style: TextStyle(fontSize: 11.5, color: AppColors.secondaryText, height: 1.4),
                ),
              ),
              const SizedBox(height: 14),
              const Text(
                'Type DELETE below to confirm:',
                style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: AppColors.primaryText),
              ),
              const SizedBox(height: 6),
              TextField(
                controller: _confirmController,
                enabled: !_isDeleting,
                textCapitalization: TextCapitalization.characters,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  hintText: 'DELETE',
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: const BorderSide(color: AppColors.error, width: 1.5),
                  ),
                ),
              ),
              if (_errorMessage != null) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.errorBackground,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppColors.errorBorder),
                  ),
                  child: Text(
                    _errorMessage!,
                    style: const TextStyle(fontSize: 12, color: AppColors.error, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: _isDeleting ? null : () => Navigator.of(context).pop(false),
            child: const Text('Cancel', style: TextStyle(color: AppColors.secondaryText)),
          ),
          ElevatedButton(
            onPressed: _canConfirm ? _submitDeletion : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.error,
              foregroundColor: Colors.white,
              disabledBackgroundColor: AppColors.error.withValues(alpha: 0.35),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: _isDeleting
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Text(
                    'Permanently Delete',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
          ),
        ],
      ),
    );
  }
}
