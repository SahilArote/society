import 'package:flutter/material.dart';
import '../../../models/lost_found_model.dart';
import '../../../services/api_service.dart';
import '../../../services/storage_service.dart';

const List<Map<String, String>> kCommunityReportReasons = [
  {'code': 'INAPPROPRIATE', 'label': 'Inappropriate or offensive content'},
  {'code': 'HARASSMENT', 'label': 'Harassment, threats, or hate speech'},
  {'code': 'SPAM', 'label': 'Spam, advertisements, or repetitive posts'},
  {'code': 'SCAM_FRAUD', 'label': 'Scam, fraud, or misleading information'},
  {'code': 'IMPERSONATION', 'label': 'Impersonation or false identity'},
  {'code': 'OTHER', 'label': 'Other community guideline violation'},
];

/// Validates community post text on-device before hitting backend moderation rules.
String? validateCommunityPostText(String title, String description, String location) {
  final combined = '${title.trim()}\n${description.trim()}\n${location.trim()}';
  final objectionableRegex = RegExp(
    r'\b(fuck|fucking|shit|bitch|asshole|bastard|slut|whore|dickhead|motherfucker|madarchod|behenchod|bhosdike|chutiya|harami|kamina|rape|kill\s+yourself|kys|nude|porn|xxx)\b',
    caseSensitive: false,
  );
  if (objectionableRegex.hasMatch(combined)) {
    return 'Please remove abusive or offensive language before posting.';
  }
  final linkRegex = RegExp(
    r'(https?:\/\/\S+|www\.\S+|bit\.ly\/\S+|t\.me\/\S+|wa\.me\/\S+)',
    caseSensitive: false,
  );
  if (linkRegex.hasMatch(combined)) {
    return 'External links and promotional URLs are not permitted in Lost & Found posts.';
  }
  return null;
}

/// Shows a report bottom sheet with standardized policy reasons.
/// Returns `true` if a report was submitted, or `false`/null otherwise.
Future<bool> showReportPostSheet(
  BuildContext context,
  LostFoundModel item, {
  Future<void> Function()? onUserBlocked,
}) async {
  final submitted = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: (_) => _ReportPostSheet(item: item),
  );

  if (submitted == true && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: const Text('Report submitted for moderator review.'),
        backgroundColor: const Color(0xFF15803D),
        behavior: SnackBarBehavior.floating,
        action: onUserBlocked != null
            ? SnackBarAction(
                label: 'Block User',
                textColor: Colors.white,
                onPressed: () async {
                  final blocked = await confirmAndBlockUser(
                    context,
                    userId: item.authorId,
                    userName: item.authorName,
                  );
                  if (blocked) {
                    await onUserBlocked();
                  }
                },
              )
            : null,
      ),
    );
    return true;
  }
  return false;
}

class _ReportPostSheet extends StatefulWidget {
  final LostFoundModel item;

  const _ReportPostSheet({required this.item});

  @override
  State<_ReportPostSheet> createState() => _ReportPostSheetState();
}

class _ReportPostSheetState extends State<_ReportPostSheet> {
  String _selectedReason = kCommunityReportReasons.first['code']!;
  final TextEditingController _detailsController = TextEditingController();
  bool _isSubmitting = false;
  String? _errorMessage;

  @override
  void dispose() {
    _detailsController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });
    try {
      await ApiService.reportCommunityContent(
        targetId: widget.item.id,
        reason: _selectedReason,
        details: _detailsController.text.trim(),
      );
      if (mounted) {
        Navigator.pop(context, true);
      }
    } catch (e) {
      final msg = e is ApiException
          ? e.message
          : 'Unable to submit report right now. Please try again.';
      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _errorMessage = msg;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        16,
        20,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.flag_rounded, color: Color(0xFFDC2626), size: 22),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Report Community Post',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded, color: Color(0xFF64748B)),
                  onPressed: _isSubmitting ? null : () => Navigator.pop(context, false),
                ),
              ],
            ),
            Text(
              'Tell our society moderators why "${widget.item.title}" violates NexGate Community Guidelines.',
              style: const TextStyle(fontSize: 13, color: Color(0xFF475569)),
            ),
            const SizedBox(height: 10),
            ...kCommunityReportReasons.map((entry) {
              final code = entry['code']!;
              final label = entry['label']!;
              final isSelected = _selectedReason == code;
              return InkWell(
                onTap: _isSubmitting
                    ? null
                    : () {
                        setState(() {
                          _selectedReason = code;
                          _errorMessage = null;
                        });
                      },
                borderRadius: BorderRadius.circular(10),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                  child: Row(
                    children: [
                      Icon(
                        isSelected
                            ? Icons.radio_button_checked_rounded
                            : Icons.radio_button_off_rounded,
                        size: 20,
                        color: isSelected
                            ? const Color(0xFFDC2626)
                            : const Color(0xFF94A3B8),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          label,
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
            const SizedBox(height: 8),
            TextField(
              controller: _detailsController,
              enabled: !_isSubmitting,
              maxLines: 3,
              maxLength: 500,
              decoration: InputDecoration(
                labelText: 'Additional details (optional)',
                hintText: 'Provide any helpful context for society admins...',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            if (_errorMessage != null) ...[
              const SizedBox(height: 8),
              Text(
                _errorMessage!,
                style: const TextStyle(
                  fontSize: 12.5,
                  color: Color(0xFFDC2626),
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFDC2626),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: _isSubmitting ? null : _submit,
                child: _isSubmitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                        ),
                      )
                    : const Text(
                        'Submit Report',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Confirms blocking a neighbor, calls backend, caches locally, and notifies moderator queue.
Future<bool> confirmAndBlockUser(
  BuildContext context, {
  required String userId,
  required String userName,
}) async {
  bool isBlocking = false;
  String? errorMessage;

  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (dialogCtx) {
      return StatefulBuilder(
        builder: (ctx, setDialogState) {
          return AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            title: Row(
              children: [
                const Icon(Icons.block_rounded, color: Color(0xFFDC2626), size: 22),
                const SizedBox(width: 8),
                Expanded(child: Text('Block $userName?')),
              ],
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Blocking $userName immediately removes all of their community posts from your feed and notifies your society moderators.',
                  style: const TextStyle(fontSize: 13.5, color: Color(0xFF475569), height: 1.4),
                ),
                const SizedBox(height: 8),
                const Text(
                  'You can review and unblock neighbors anytime from Blocked Users.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                if (errorMessage != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    errorMessage!,
                    style: const TextStyle(
                      fontSize: 12.5,
                      color: Color(0xFFDC2626),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ],
            ),
            actions: [
              TextButton(
                onPressed: isBlocking ? null : () => Navigator.pop(dialogCtx, false),
                child: const Text('Cancel'),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFDC2626),
                  foregroundColor: Colors.white,
                ),
                onPressed: isBlocking
                    ? null
                    : () async {
                        setDialogState(() {
                          isBlocking = true;
                          errorMessage = null;
                        });
                        try {
                          await ApiService.blockCommunityUser(
                            userId,
                            reason: 'Blocked by resident in Community module',
                          );
                          if (dialogCtx.mounted) {
                            Navigator.pop(dialogCtx, true);
                          }
                        } catch (e) {
                          final msg = e is ApiException
                              ? e.message
                              : 'Unable to block user right now. Please try again.';
                          if (dialogCtx.mounted) {
                            setDialogState(() {
                              isBlocking = false;
                              errorMessage = msg;
                            });
                          }
                        }
                      },
                child: isBlocking
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                        ),
                      )
                    : const Text('Block User'),
              ),
            ],
          );
        },
      );
    },
  );

  if (result == true && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$userName has been blocked and their posts were hidden.'),
        backgroundColor: const Color(0xFF0F172A),
        behavior: SnackBarBehavior.floating,
      ),
    );
    return true;
  }
  return false;
}

/// Opens a modal sheet to view and unblock blocked community users.
Future<void> showBlockedUsersSheet(
  BuildContext context, {
  Future<void> Function()? onChanged,
}) async {
  List<Map<String, dynamic>> blockedUsers = [];
  bool isLoading = true;
  String? errorMsg;
  bool didLoadOnce = false;

  Future<void> loadList(StateSetter setSheetState) async {
    try {
      final fetched = await ApiService.fetchBlockedCommunityUsers();
      setSheetState(() {
        blockedUsers = fetched;
        isLoading = false;
        errorMsg = null;
      });
    } catch (_) {
      final cachedIds = StorageService.getBlockedUserIds();
      setSheetState(() {
        blockedUsers = cachedIds
            .map((id) => {'blockedUserId': id, 'blockedUserName': 'Blocked Neighbor'})
            .toList();
        isLoading = false;
        errorMsg = null;
      });
    }
  }

  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: (sheetCtx) {
      return StatefulBuilder(
        builder: (ctx, setSheetState) {
          if (!didLoadOnce) {
            didLoadOnce = true;
            loadList(setSheetState);
          }

          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxHeight: MediaQuery.of(ctx).size.height * 0.65,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.shield_outlined, color: Color(0xFF0F172A)),
                        const SizedBox(width: 8),
                        const Expanded(
                          child: Text(
                            'Blocked Users',
                            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close_rounded),
                          onPressed: () => Navigator.pop(sheetCtx),
                        ),
                      ],
                    ),
                    const Text(
                      'Posts from blocked users are automatically hidden from your Community feed.',
                      style: TextStyle(fontSize: 12.5, color: Color(0xFF64748B)),
                    ),
                    const SizedBox(height: 12),
                    if (isLoading)
                      const Padding(
                        padding: EdgeInsets.all(24),
                        child: Center(child: CircularProgressIndicator()),
                      )
                    else if (errorMsg != null)
                      Text(errorMsg!, style: const TextStyle(color: Color(0xFFDC2626)))
                    else if (blockedUsers.isEmpty)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 28),
                        child: Center(
                          child: Text(
                            'You have not blocked any neighbors.',
                            style: TextStyle(fontSize: 13.5, color: Color(0xFF64748B)),
                          ),
                        ),
                      )
                    else
                      Flexible(
                        child: ListView.separated(
                          shrinkWrap: true,
                          itemCount: blockedUsers.length,
                          separatorBuilder: (_, _) => const Divider(height: 1),
                          itemBuilder: (_, idx) {
                            final item = blockedUsers[idx];
                            final userId = item['blockedUserId']?.toString() ?? '';
                            final name = item['blockedUserName']?.toString() ?? 'Resident';
                            final flat = item['blockedUserFlat']?.toString() ?? '';

                            return ListTile(
                              contentPadding: EdgeInsets.zero,
                              leading: CircleAvatar(
                                backgroundColor: const Color(0xFFFEE2E2),
                                child: Text(
                                  name.isNotEmpty ? name[0].toUpperCase() : 'R',
                                  style: const TextStyle(
                                    color: Color(0xFFDC2626),
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              title: Text(
                                name,
                                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                              ),
                              subtitle: flat.isNotEmpty
                                  ? Text('Flat $flat', style: const TextStyle(fontSize: 12))
                                  : null,
                              trailing: TextButton(
                                onPressed: () async {
                                  try {
                                    await ApiService.unblockCommunityUser(userId);
                                    setSheetState(() {
                                      blockedUsers.removeWhere(
                                        (u) => u['blockedUserId']?.toString() == userId,
                                      );
                                    });
                                    if (onChanged != null) {
                                      await onChanged();
                                    }
                                    if (sheetCtx.mounted) {
                                      ScaffoldMessenger.of(sheetCtx).showSnackBar(
                                        SnackBar(
                                          content: Text('$name unblocked.'),
                                          behavior: SnackBarBehavior.floating,
                                        ),
                                      );
                                    }
                                  } catch (e) {
                                    if (sheetCtx.mounted) {
                                      ScaffoldMessenger.of(sheetCtx).showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            e is ApiException
                                                ? e.message
                                                : 'Failed to unblock user',
                                          ),
                                          backgroundColor: const Color(0xFFDC2626),
                                        ),
                                      );
                                    }
                                  }
                                },
                                child: const Text('Unblock'),
                              ),
                            );
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),
          );
        },
      );
    },
  );
}
