import 'package:flutter/material.dart';
import 'dashboard/owner_dashboard.dart';

class IFCDCBarbersApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'IFCDC Barbers',
      theme: ThemeData.dark(),
      home: OwnerDashboard(),
    );
  }
}
