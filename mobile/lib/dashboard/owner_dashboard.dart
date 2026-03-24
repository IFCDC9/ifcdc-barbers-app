import 'package:flutter/material.dart';

class OwnerDashboard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("IFCDC Barbers")),
      body: ListView(
        children: [
          ListTile(title: Text("Manage Services")),
          ListTile(title: Text("View Appointments")),
          ListTile(title: Text("Set Location")),
        ],
      ),
    );
  }
}
